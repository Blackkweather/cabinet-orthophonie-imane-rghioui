import { TRPCError } from "@trpc/server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import {
  REF_ALPHABET, addDays, formatLongDate, formatRef, getService,
  isDateStr, isTimeStr, normalizePhone, nowInCabinet, openingHoursLines, slotsForDay,
} from "../shared/booking";
import { getSchedule, getSettings } from "./settingsStore";
import { getBookingStore, SlotTakenError } from "./bookingStore";
import { ENV } from "./_core/env";
import { notifyOwner } from "./_core/notification";
import { throttled as rateLimited } from "./_core/rateLimit";
import { publicProcedure, router } from "./_core/trpc";

const makeRef = () =>
  formatRef(Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join(""));

const clientKey = (req: { ip?: string }) => req.ip ?? "unknown";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform(v => (v ? v : null));

export const bookingRouter = router({
  /** Public site configuration: contact details, bookable services and opening hours. */
  config: publicProcedure.query(async () => {
    const s = await getSettings();
    return {
      contact: s.contact,
      whatsapp: s.contact.whatsapp,
      horizonDays: s.horizonDays,
      services: s.services.filter(x => x.active),
      hoursLines: s.contact.showHours ? openingHoursLines(s.hours) : [],
    };
  }),

  /** Bookable start times for each day of the window. */
  slots: publicProcedure
    .input(z.object({
      serviceId: z.string().max(32),
      days: z.number().int().min(1).max(181).optional(),
    }))
    .query(async ({ input }) => {
      const cfg = await getSchedule();
      const today = nowInCabinet().date;
      const n = Math.min(input.days ?? cfg.horizonDays, cfg.horizonDays + 1);
      const dates = Array.from({ length: n }, (_, i) => addDays(today, i));
      const taken = await (await getBookingStore()).takenCells(dates);
      return dates.map(date => ({ date, times: slotsForDay(date, input.serviceId, taken, new Date(), cfg) }));
    }),

  create: publicProcedure
    .input(z.object({
      serviceId: z.string().max(32),
      date: z.string().refine(isDateStr, "Date invalide"),
      time: z.string().refine(isTimeStr, "Heure invalide"),
      fullName: z.string().trim().min(2, "Indiquez votre nom").max(120),
      phone: z.string().trim().max(30),
      email: z.string().trim().max(320).optional().transform(v => v || null)
        .refine(v => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email invalide"),
      patientName: optionalText(120),
      note: optionalText(1000),
      /** Honeypot: real users never fill this. */
      website: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // Bots get a fake success so they don't learn the trap exists.
      if (input.website) {
        return { ref: makeRef(), serviceId: input.serviceId, date: input.date, time: input.time, durationMin: 0, label: "" };
      }
      if (rateLimited(`book:${clientKey(ctx.req)}`, 6, 60 * 60 * 1000)) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Trop de demandes. Réessayez plus tard." });
      }

      const phone = normalizePhone(input.phone);
      if (!phone) throw new TRPCError({ code: "BAD_REQUEST", message: "Numéro de téléphone invalide" });

      const cfg = await getSchedule();
      const service = getService(input.serviceId, cfg.services);
      if (!service || !service.active) throw new TRPCError({ code: "BAD_REQUEST", message: "Ce type de rendez-vous n’est pas disponible." });
      const store = await getBookingStore();

      if ((await store.countUpcomingByPhone(phone, nowInCabinet().date)) >= cfg.maxUpcomingPerPhone) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Ce numéro a déjà des rendez-vous à venir. Contactez le cabinet pour en ajouter.",
        });
      }

      // Re-check availability server-side: never trust the client's slot list.
      const taken = await store.takenCells([input.date]);
      if (!slotsForDay(input.date, input.serviceId, taken, new Date(), cfg).includes(input.time)) {
        throw new TRPCError({ code: "CONFLICT", message: "Ce créneau n’est plus disponible." });
      }

      const ref = makeRef();
      try {
        await store.create({
          ref, serviceId: input.serviceId, date: input.date, time: input.time,
          durationMin: service.durationMin, fullName: input.fullName, phone,
          email: input.email, patientName: input.patientName, note: input.note,
        });
      } catch (error) {
        if (error instanceof SlotTakenError) {
          throw new TRPCError({ code: "CONFLICT", message: "Ce créneau vient d’être pris." });
        }
        throw error;
      }

      // Best effort. By default the alert carries no personal data: reference, day, time and type only.
      notifyOwner({
        title: `Nouveau rendez-vous · ${service.label}`,
        content: `${formatLongDate(input.date)} à ${input.time}
Réf. ${ref}` +
          (ENV.notifyIncludeDetails ? `
${input.fullName} · ${phone}${input.patientName ? `
Patient : ${input.patientName}` : ""}${input.note ? `
Note : ${input.note}` : ""}` : ""),
      }).catch(() => undefined);

      return { ref, serviceId: input.serviceId, date: input.date, time: input.time, durationMin: service.durationMin, label: service.label };
    }),

  /** Cancel with the reference plus the phone used to book. */
  cancel: publicProcedure
    .input(z.object({ ref: z.string().trim().toUpperCase().max(16), phone: z.string().trim().max(30) }))
    .mutation(async ({ input, ctx }) => {
      if (rateLimited(`cancel:${clientKey(ctx.req)}`, 10, 60 * 60 * 1000)) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Trop de tentatives." });
      }
      const store = await getBookingStore();
      const found = await store.find(input.ref);
      const phone = normalizePhone(input.phone);
      // Same error for "unknown ref" and "wrong phone" so refs can't be probed.
      if (!found || !phone || found.phone !== phone || found.status !== "confirmed") {
        throw new TRPCError({ code: "NOT_FOUND", message: "Rendez-vous introuvable." });
      }
      await store.cancel(found.ref);
      return { ok: true as const };
    }),
});

