import { TRPCError } from "@trpc/server";
import { randomInt } from "node:crypto";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "./db";
import { hashPassword, verifyPassword } from "./_core/password";
import { throttled } from "./_core/rateLimit";
import { contentSchema, mediaIdsOf } from "../shared/content";
import { getContent, saveContent } from "./contentStore";
import { deleteUnusedMedia, mediaExists } from "./mediaStore";
import { getOwnerHash, setOwnerHash } from "./ownerStore";
import { appSettings, bookings, closures, patients, sessionNotes } from "../drizzle/schema";
import {
  REF_ALPHABET, addDays, formatRef, getService, isDateStr, isTimeStr, normalizePhone,
} from "../shared/booking";
import { adminStore, NotFoundError } from "./adminStore";
import { SlotTakenError } from "./bookingStore";
import { adminProcedure, router } from "./_core/trpc";
import { patientStore } from "./patientStore";
import {
  addClosure, closureSchema, getSettings, invalidateSettingsCache, listClosures, removeClosure, saveSettings, settingsSchema,
} from "./settingsStore";

const makeRef = () =>
  formatRef(Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join(""));

const text = (max: number) => z.string().trim().max(max).optional().transform(v => v || null);
const phoneField = z
  .string().trim().max(30).optional()
  .transform(v => (v ? v : null))
  .refine(v => v === null || normalizePhone(v) !== null, "Téléphone invalide")
  .transform(v => (v ? normalizePhone(v) : null));
const emailField = z
  .string().trim().max(320).optional()
  .transform(v => v || null)
  .refine(v => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email invalide");
const dateField = z.string().refine(isDateStr, "Date invalide");
const timeField = z.string().refine(isTimeStr, "Heure invalide (créneaux de 30 minutes)");
const idField = z.number().int().positive();
const statusField = z.enum(["confirmed", "cancelled", "done", "no_show"]);

const patientInput = z.object({
  firstName: z.string().trim().min(1, "Prénom requis").max(80),
  lastName: z.string().trim().min(1, "Nom requis").max(80),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).nullable().optional().transform(v => v ?? null),
  guardianName: text(120),
  phone: phoneField,
  email: emailField,
  address: text(200),
  school: text(120),
  referredBy: text(160),
  diagnosis: text(200),
  objective: text(200),
  notes: text(4000),
});

const wrap = async <T>(fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof SlotTakenError) throw new TRPCError({ code: "CONFLICT", message: "Ce créneau est déjà occupé." });
    if (e instanceof NotFoundError) throw new TRPCError({ code: "NOT_FOUND", message: "Élément introuvable." });
    if (e instanceof Error && e.message === "CANCELLED") throw new TRPCError({ code: "BAD_REQUEST", message: "Rétablissez d’abord ce rendez-vous annulé." });
    throw e;
  }
};

export const adminRouter = router({
  /** Lets the dashboard explain clearly when the database is not connected. */
  status: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { database: false as const };
    try {
      await db.execute(sql`select 1`);
      return { database: true as const };
    } catch {
      return { database: false as const };
    }
  }),

  /** Texts, photos and Google titles of the public pages. */
  content: router({
    get: adminProcedure.query(() => getContent()),
    save: adminProcedure.input(contentSchema).mutation(async ({ input }) => {
      const ids = [...mediaIdsOf(input)];
      const known = await mediaExists(ids);
      if (ids.some(id => !known.has(id))) throw new TRPCError({ code: "BAD_REQUEST", message: "Une photo n’existe plus : renvoyez-la puis enregistrez de nouveau." });
      const saved = await saveContent(input);
      await deleteUnusedMedia(mediaIdsOf(saved)).catch(e => console.warn("[Media] cleanup failed:", (e as Error).message));
      return saved;
    }),
  }),

  /** The owner's own sign-in. */
  account: router({
    changePassword: adminProcedure
      .input(z.object({ current: z.string().max(200), next: z.string().min(10, "10 caractères minimum.").max(200) }))
      .mutation(async ({ input, ctx }) => {
        if (throttled(`pw:${ctx.req.ip ?? "unknown"}`, 5, 15 * 60 * 1000)) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Trop de tentatives. Réessayez dans quelques minutes." });
        }
        if (!(await verifyPassword(input.current, await getOwnerHash()))) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Le mot de passe actuel est incorrect." });
        }
        if (input.next === input.current) throw new TRPCError({ code: "BAD_REQUEST", message: "Le nouveau mot de passe doit être différent." });
        await setOwnerHash(await hashPassword(input.next));
        return { ok: true as const };
      }),
  }),

  /** Everything the cabinet owns, as one file to keep. Photos are not included (they are re-uploadable). */
  backup: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "La base de données n’est pas disponible." });
    const [b, p, n, c, s] = await Promise.all([
      db.select().from(bookings), db.select().from(patients), db.select().from(sessionNotes), db.select().from(closures), db.select().from(appSettings),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      note: "Sauvegarde du site du cabinet : rendez-vous, patients, journal des séances, fermetures et réglages. Données confidentielles.",
      bookings: b, patients: p, sessionNotes: n, closures: c,
      settings: s.filter(r => r.key !== "owner"), // never export the password hash
      content: await getContent(),
    };
  }),

  bookings: router({
    list: adminProcedure
      .input(z.object({
        from: dateField,
        to: dateField,
        statuses: z.array(statusField).max(4).optional(),
        search: z.string().max(100).optional(),
      }))
      .query(async ({ input }) => {
        if (input.to < input.from || addDays(input.from, 400) < input.to) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Période invalide (400 jours maximum)." });
        }
        const settings = await getSettings();
        const rows = await adminStore.listBookings(input);
        return rows.map(b => ({ ...b, label: getService(b.serviceId, settings.services)?.label ?? b.serviceId }));
      }),

    /** Book on behalf of a patient. Skips lead time, hours and closures, but never double-books. */
    create: adminProcedure
      .input(z.object({
        serviceId: z.string().max(32),
        date: dateField,
        time: timeField,
        durationMin: z.number().int().min(30).max(480).refine(n => n % 30 === 0, "Durée : multiple de 30 minutes").optional(),
        fullName: z.string().trim().min(2, "Indiquez un nom").max(120),
        phone: z.string().trim().max(30),
        email: emailField,
        patientName: text(120),
        note: text(1000),
        adminNote: text(2000),
        patientId: idField.nullable().optional().transform(v => v ?? null),
      }))
      .mutation(async ({ input }) => {
        const settings = await getSettings();
        const service = getService(input.serviceId, settings.services);
        if (!service) throw new TRPCError({ code: "BAD_REQUEST", message: "Service inconnu." });
        const phone = normalizePhone(input.phone);
        if (!phone) throw new TRPCError({ code: "BAD_REQUEST", message: "Numéro de téléphone invalide" });
        const ref = makeRef();
        const id = await wrap(() => adminStore.createBooking({
          ref, serviceId: service.id, date: input.date, time: input.time,
          durationMin: input.durationMin ?? service.durationMin,
          fullName: input.fullName, phone, email: input.email, patientName: input.patientName,
          note: input.note, adminNote: input.adminNote, patientId: input.patientId,
        }));
        return { id, ref };
      }),

    update: adminProcedure
      .input(z.object({
        id: idField,
        data: z.object({
          fullName: z.string().trim().min(2).max(120),
          phone: z.string().trim().max(30),
          email: emailField,
          patientName: text(120),
          note: text(1000),
          adminNote: text(2000),
          patientId: idField.nullable(),
        }).partial(),
      }))
      .mutation(({ input }) => wrap(async () => {
        const data: Record<string, unknown> = { ...input.data };
        if (input.data.phone !== undefined) {
          const phone = normalizePhone(input.data.phone);
          if (!phone) throw new TRPCError({ code: "BAD_REQUEST", message: "Numéro de téléphone invalide" });
          data.phone = phone;
        }
        return adminStore.updateBooking(input.id, data);
      })),

    reschedule: adminProcedure
      .input(z.object({ id: idField, date: dateField, time: timeField, serviceId: z.string().max(32).optional(), durationMin: z.number().int().min(30).max(480).optional() }))
      .mutation(({ input }) => wrap(async () => {
        const current = await adminStore.getBooking(input.id);
        if (!current) throw new NotFoundError();
        const settings = await getSettings();
        const service = getService(input.serviceId ?? current.serviceId, settings.services);
        const serviceId = input.serviceId ?? current.serviceId;
        if (input.serviceId && !service) throw new TRPCError({ code: "BAD_REQUEST", message: "Service inconnu." });
        const durationMin = input.durationMin ?? (input.serviceId ? service!.durationMin : current.durationMin);
        return adminStore.rescheduleBooking(input.id, { date: input.date, time: input.time, serviceId, durationMin });
      })),

    setStatus: adminProcedure
      .input(z.object({ id: idField, status: statusField }))
      .mutation(({ input }) => wrap(() => adminStore.setStatus(input.id, input.status))),

    delete: adminProcedure
      .input(z.object({ id: idField }))
      .mutation(async ({ input }) => {
        await adminStore.deleteBooking(input.id);
        return { ok: true as const };
      }),
  }),

  patients: router({
    list: adminProcedure
      .input(z.object({ search: z.string().max(100).optional(), status: z.enum(["active", "pending", "archived", "all"]).optional() }).optional())
      .query(({ input }) => patientStore.list(input ?? {})),
    counts: adminProcedure.query(() => patientStore.counts()),

    /** Full file: details, session journal and every booking linked to this patient. */
    get: adminProcedure.input(z.object({ id: idField })).query(({ input }) => wrap(async () => {
      const patient = await patientStore.get(input.id);
      if (!patient) throw new NotFoundError();
      const [notes, bookings] = await Promise.all([
        adminStore.notesFor(input.id),
        adminStore.bookingsForPatient(input.id, patient.phone),
      ]);
      const settings = await getSettings();
      return {
        patient,
        notes,
        bookings: bookings.map(b => ({ ...b, label: getService(b.serviceId, settings.services)?.label ?? b.serviceId })),
      };
    })),

    create: adminProcedure.input(patientInput).mutation(({ input }) => patientStore.create(input)),

    update: adminProcedure
      .input(z.object({ id: idField, data: patientInput.partial().extend({ status: z.enum(["active", "pending", "archived"]).optional() }) }))
      .mutation(async ({ input }) => {
        const row = await patientStore.update(input.id, input.data);
        if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Patient introuvable." });
        return row;
      }),

    delete: adminProcedure.input(z.object({ id: idField })).mutation(async ({ input }) => {
      await adminStore.deletePatient(input.id);
      return { ok: true as const };
    }),

    addNote: adminProcedure
      .input(z.object({ patientId: idField, date: dateField, content: z.string().trim().min(1, "Écrivez quelque chose").max(4000) }))
      .mutation(({ input }) => wrap(async () => {
        await adminStore.addNote(input.patientId, input.date, input.content);
        return { ok: true as const };
      })),

    deleteNote: adminProcedure.input(z.object({ id: idField })).mutation(async ({ input }) => {
      await adminStore.deleteNote(input.id);
      return { ok: true as const };
    }),
  }),

  settings: router({
    get: adminProcedure.query(async () => ({ settings: await getSettings(), closures: await listClosures() })),

    save: adminProcedure.input(settingsSchema).mutation(async ({ input }) => {
      invalidateSettingsCache();
      return saveSettings(input);
    }),

    addClosure: adminProcedure.input(closureSchema).mutation(async ({ input }) => ({ id: await addClosure(input) })),

    removeClosure: adminProcedure.input(z.object({ id: idField })).mutation(async ({ input }) => {
      await removeClosure(input.id);
      return { ok: true as const };
    }),
  }),
});
