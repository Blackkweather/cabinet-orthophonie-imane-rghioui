import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import { hashPassword, verifyPassword } from "./_core/password";
import { readSessionUser } from "./_core/session";
import { SESSION_COOKIE } from "../shared/const";
import type { TrpcContext } from "./_core/context";

const PASSWORD = "correct horse battery staple";
let hash = "";
beforeAll(async () => { hash = await hashPassword(PASSWORD); });
afterEach(() => vi.unstubAllEnvs());

function configure() {
  vi.stubEnv("OWNER_EMAIL", "Imane@Example.com");
  vi.stubEnv("OWNER_PASSWORD_HASH", hash);
  vi.stubEnv("SESSION_SECRET", "x".repeat(48));
}

let n = 0;
function makeCtx(user: TrpcContext["user"] = null) {
  const cookies: Array<{ name: string; value: string; options: any }> = [];
  const cleared: string[] = [];
  const ctx = {
    user,
    req: { headers: {}, ip: `192.0.2.${++n}` },
    res: {
      cookie: (name: string, value: string, options: any) => cookies.push({ name, value, options }),
      clearCookie: (name: string) => cleared.push(name),
    },
  } as unknown as TrpcContext;
  return { ctx, cookies, cleared };
}

describe("password hashing", () => {
  it("verifies the right password and rejects wrong or malformed input", async () => {
    expect(await verifyPassword(PASSWORD, hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
    expect(await verifyPassword(PASSWORD, "not-a-hash")).toBe(false);
    expect(await verifyPassword(PASSWORD, "scrypt$99999999$8$3$AA==$AA==")).toBe(false);
  });
  it("salts every hash", async () => {
    expect(await hashPassword(PASSWORD)).not.toEqual(hash);
  });
});

describe("auth.login", () => {
  it("signs the owner in with an httpOnly, lax session cookie", async () => {
    configure();
    const { ctx, cookies } = makeCtx();
    await appRouter.createCaller(ctx).auth.login({ email: " imane@example.com ", password: PASSWORD });
    expect(cookies).toHaveLength(1);
    expect(cookies[0].name).toBe(SESSION_COOKIE);
    expect(cookies[0].options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    // The issued token must be accepted by the session reader.
    const user = await readSessionUser({ headers: { cookie: `${SESSION_COOKIE}=${cookies[0].value}` } });
    expect(user).toMatchObject({ role: "admin", email: "Imane@Example.com" });
  });

  it("rejects a wrong password and a wrong email with the same message, and sets no cookie", async () => {
    configure();
    const a = makeCtx(), b = makeCtx();
    const badPass = appRouter.createCaller(a.ctx).auth.login({ email: "imane@example.com", password: "nope" });
    const badMail = appRouter.createCaller(b.ctx).auth.login({ email: "other@example.com", password: PASSWORD });
    // Settle both together: a rejection that nobody awaits yet would be reported as unhandled.
    const results = await Promise.allSettled([badPass, badMail]);
    for (const r of results) {
      expect(r.status).toBe("rejected");
      expect((r as PromiseRejectedResult).reason).toMatchObject({ code: "UNAUTHORIZED", message: "Email ou mot de passe incorrect." });
    }
    expect(a.cookies.length + b.cookies.length).toBe(0);
  });

  it("throttles repeated attempts from one address", async () => {
    configure();
    const { ctx } = makeCtx();
    const caller = appRouter.createCaller(ctx);
    for (let i = 0; i < 5; i++) await caller.auth.login({ email: "x@y.z", password: "bad" }).catch(() => undefined);
    await expect(caller.auth.login({ email: "imane@example.com", password: PASSWORD })).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
  });

  it("refuses to run unconfigured instead of letting anyone in", async () => {
    const { ctx } = makeCtx();
    await expect(appRouter.createCaller(ctx).auth.login({ email: "a@b.c", password: "x" })).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });
});

describe("sessions", () => {
  it("rejects tampered, foreign-key and missing tokens", async () => {
    configure();
    const { ctx, cookies } = makeCtx();
    await appRouter.createCaller(ctx).auth.login({ email: "imane@example.com", password: PASSWORD });
    const token = cookies[0].value;
    expect(await readSessionUser({ headers: { cookie: `${SESSION_COOKIE}=${token.slice(0, -2)}xx` } })).toBeNull();
    expect(await readSessionUser({ headers: {} })).toBeNull();
    vi.stubEnv("SESSION_SECRET", "y".repeat(48));
    expect(await readSessionUser({ headers: { cookie: `${SESSION_COOKIE}=${token}` } })).toBeNull();
  });

  it("auth.me hides everything when signed out, and logout clears the cookie", async () => {
    const out = makeCtx();
    expect(await appRouter.createCaller(out.ctx).auth.me()).toBeNull();
    await appRouter.createCaller(out.ctx).auth.logout();
    expect(out.cleared).toEqual([SESSION_COOKIE]);
  });
});
