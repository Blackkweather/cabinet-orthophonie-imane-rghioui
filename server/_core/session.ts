import { parse as parseCookies } from "cookie";
import type { CookieOptions, Request } from "express";
import { jwtVerify, SignJWT } from "jose";
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "../../shared/const";
import { ENV } from "./env";

export type SessionUser = {
  id: number;
  openId: string;
  name: string;
  email: string;
  role: "admin";
};

const key = () => {
  if (ENV.sessionSecret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(ENV.sessionSecret);
};

export const sessionCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: ENV.isProduction,
  sameSite: "lax", // blocks cross-site POSTs from carrying the cookie (CSRF)
  path: "/",
});

export async function createSessionToken(): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key());
}

/** The signed-in owner, or null. Never throws: a bad cookie just means "not signed in". */
export async function readSessionUser(req: Pick<Request, "headers">): Promise<SessionUser | null> {
  const token = parseCookies(req.headers.cookie ?? "")[SESSION_COOKIE];
  if (!token || ENV.sessionSecret.length < 32 || !ENV.ownerEmail) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (payload.sub !== "owner") return null;
    return { id: 1, openId: "owner", name: "Imane Rghioui", email: ENV.ownerEmail, role: "admin" };
  } catch {
    return null;
  }
}
