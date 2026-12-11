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
import { adminRouter } from "./adminRouter";
import { getContent } from "./contentStore";
import { getOwnerHash } from "./ownerStore";
import { bookingRouter } from "./bookingRouter";

const digest = (s: string) => createHash("sha256").update(s.trim().toLowerCase()).digest();

// A real scrypt hash of a random string: verified when the email is wrong so both paths cost the same.
const DUMMY_HASH = "scrypt$32768$8$3$AAAAAAAAAAAAAAAAAAAAAA==$" + Buffer.alloc(64).toString("base64");

export const appRouter = router({
  system: systemRouter,
  booking: bookingRouter,
  admin: adminRouter,
  /** Texts, photos and Google titles edited from the dashboard (public: it is what the site displays). */
  content: router({ get: publicProcedure.query(() => getContent()) }),
  auth: router({
    me: publicProcedure.query(({ ctx }) => (ctx.user ? { name: ctx.user.name, email: ctx.user.email, role: ctx.user.role } : null)),

    login: publicProcedure
      .input(z.object({ email: z.string().trim().max(320), password: z.string().max(200) }))
      .mutation(async ({ input, ctx }) => {
        if (throttled(`login:${ctx.req.ip ?? "unknown"}`, 5, 15 * 60 * 1000)) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Trop de tentatives. Réessayez dans quelques minutes." });
        }
        const ownerHash = await getOwnerHash();
        if (!ENV.ownerEmail || !ownerHash || ENV.sessionSecret.length < 32) {
          console.error("[Auth] OWNER_EMAIL, OWNER_PASSWORD_HASH and SESSION_SECRET (32+ chars) must be set.");
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "La connexion n’est pas configurée." });
        }
        const emailOk = timingSafeEqual(digest(input.email), digest(ENV.ownerEmail));
        // Always run the password check, whichever field is wrong, so timing reveals nothing.
        const passwordOk = await verifyPassword(input.password, emailOk ? ownerHash : DUMMY_HASH);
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
