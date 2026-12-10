import { TRPCError } from "@trpc/server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import {
  CABINET, REF_ALPHABET, SERVICE_IDS, addDays, formatLongDate, formatRef, getService,
  isDateStr, isTimeStr, normalizePhone, nowInCabinet, slotsForDay,
} from "../shared/booking";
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
  config: publicProcedure.query(() => ({
    whatsapp: CABINET.whatsapp,
    horizonDays: CABINET.horizonDays,
  })),

  /** Bookable start times for each day of the window. */
  slots: publicProcedure
    .input(z.object({
      serviceId: z.enum(SERVICE_IDS),
      days: z.number().int().min(1).max(CABINET.horizonDays + 1).default(CABINET.horizonDays),
    }))
    .query(async ({ input }) => {
      const today = nowInCabinet().date;
      const dates = Array.from({ length: input.days }, (_, i) => addDays(today, i));
      const taken = await (await getBookingStore()).takenCells(dates);
      return dates.map(date => ({ date, times: slotsForDay(date, input.serviceId, taken) }));
    }),

  create: publicProcedure
    .input(z.object({
      serviceId: z.enum(SERVICE_IDS),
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

      const service = getService(input.serviceId)!;
      const store = await getBookingStore();

      if ((await store.countUpcomingByPhone(phone, nowInCabinet().date)) >= CABINET.maxUpcomingPerPhone) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Ce numéro a déjà des rendez-vous à venir. Contactez le cabinet pour en ajouter.",
        });
      }

      // Re-check availability server-side: never trust the client's slot list.
      const taken = await store.takenCells([input.date]);
      if (!slotsForDay(input.date, input.serviceId, taken).includes(input.time)) {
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

