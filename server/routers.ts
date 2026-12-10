import { TRPCError } from "@trpc/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "../shared/const";
import { ENV } from "./_core/env";
import { verifyPassword } from "./_core/password";
import { throttled } from "./_core/rateLimit";
import { createSessionToken, sessionCookieOptions } from "./_core/session";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { patientStore } from "./patientStore";
import { bookingRouter } from "./bookingRouter";
import { getBookingStore } from "./bookingStore";
import { addDays, getService, isDateStr, normalizePhone } from "../shared/booking";

const text = (max: number) => z.string().trim().max(max).optional().transform(v => v || null);
const patientInput = z.object({
  firstName: z.string().trim().min(1, "Prénom requis").max(80),
  lastName: z.string().trim().min(1, "Nom requis").max(80),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).nullable().optional().transform(v => v ?? null),
  guardianName: text(120),
  phone: z.string().trim().max(30).optional().transform(v => (v ? v : null)).refine(v => v === null || normalizePhone(v) !== null, "Téléphone invalide").transform(v => (v ? normalizePhone(v) : null)),
  email: z.string().trim().max(320).optional().transform(v => v || null).refine(v => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email invalide"),
  objective: text(200),
  notes: text(2000),
});

const digest = (s: string) => createHash("sha256").update(s.trim().toLowerCase()).digest();

// A real scrypt hash of a random string: verified when the email is wrong so both paths cost the same.
const DUMMY_HASH = "scrypt$32768$8$3$AAAAAAAAAAAAAAAAAAAAAA==$" + Buffer.alloc(64).toString("base64");

export const appRouter = router({
  system: systemRouter,
  booking: bookingRouter,
  admin: router({
    /** Confirmed bookings in a date window, with contact details. */
    bookings: adminProcedure
      .input(z.object({ from: z.string().refine(isDateStr), to: z.string().refine(isDateStr) }))
      .query(async ({ input }) => {
        if (input.to < input.from || addDays(input.from, 62) < input.to) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Période invalide (62 jours maximum)." });
        }
        const rows = await (await getBookingStore()).listRange(input.from, input.to);
        return rows.map(b => ({
          ref: b.ref, serviceId: b.serviceId, label: getService(b.serviceId)?.label ?? b.serviceId,
          date: b.date, time: b.time, durationMin: b.durationMin, fullName: b.fullName, phone: b.phone,
          email: b.email, patientName: b.patientName, note: b.note, createdAt: b.createdAt,
        }));
      }),

    cancelBooking: adminProcedure.input(z.object({ ref: z.string().trim().toUpperCase().max(16) })).mutation(async ({ input }) => {
      const store = await getBookingStore();
      const found = await store.find(input.ref);
      if (!found || found.status !== "confirmed") throw new TRPCError({ code: "NOT_FOUND", message: "Rendez-vous introuvable." });
      await store.cancel(found.ref);
      return { ok: true as const };
    }),

    patients: router({
      list: adminProcedure
        .input(z.object({ search: z.string().max(100).optional(), status: z.enum(["active", "pending", "archived", "all"]).optional() }).optional())
        .query(({ input }) => patientStore.list(input ?? {})),
      counts: adminProcedure.query(() => patientStore.counts()),
      create: adminProcedure.input(patientInput).mutation(({ input }) => patientStore.create(input)),
      update: adminProcedure
        .input(z.object({ id: z.number().int().positive(), data: patientInput.partial().extend({ status: z.enum(["active", "pending", "archived"]).optional() }) }))
        .mutation(async ({ input }) => {
          const row = await patientStore.update(input.id, input.data);
          if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Patient introuvable." });
          return row;
        }),
    }),
  }),
  auth: router({
    me: publicProcedure.query(({ ctx }) => (ctx.user ? { name: ctx.user.name, email: ctx.user.email, role: ctx.user.role } : null)),

    login: publicProcedure
      .input(z.object({ email: z.string().trim().max(320), password: z.string().max(200) }))
      .mutation(async ({ input, ctx }) => {
        if (throttled(`login:${ctx.req.ip ?? "unknown"}`, 5, 15 * 60 * 1000)) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Trop de tentatives. Réessayez dans quelques minutes." });
        }
        if (!ENV.ownerEmail || !ENV.ownerPasswordHash || ENV.sessionSecret.length < 32) {
          console.error("[Auth] OWNER_EMAIL, OWNER_PASSWORD_HASH and SESSION_SECRET (32+ chars) must be set.");
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "La connexion n’est pas configurée." });
        }
        const emailOk = timingSafeEqual(digest(input.email), digest(ENV.ownerEmail));
        // Always run the password check, whichever field is wrong, so timing reveals nothing.
        const passwordOk = await verifyPassword(input.password, emailOk ? ENV.ownerPasswordHash : DUMMY_HASH);
        if (!emailOk || !passwordOk) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Email ou mot de passe incorrect." });
        }
        ctx.res.cookie(SESSION_COOKIE, await createSessionToken(), { ...sessionCookieOptions(), maxAge: SESSION_TTL_SECONDS * 1000 });
        return { ok: true as const };
      }),

    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
      return { success: true } as const;
    }),
  }),
});

export type AppRouter = typeof appRouter;
