// Editable content, photo upload and the owner's password, against a real Postgres engine (in-memory PGlite, or TEST_DATABASE_URL).
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import fs from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SESSION_COOKIE } from "../shared/const";
import { media } from "../drizzle/schema";
import { createApp } from "./_core/app";
import type { TrpcContext } from "./_core/context";
import { hashPassword } from "./_core/password";
import { injectContent, renderPage } from "./_core/seo";
import { createSessionToken } from "./_core/session";
import { invalidateContentCache } from "./contentStore";
import { getDb } from "./db";
import { appRouter } from "./routers";
import { appAdminTables, prepareTestDb } from "./testUtils";

const OWNER_PW = "une phrase de passe longue";
const ctx = (user: TrpcContext["user"], ip: string) =>
  ({ user, req: { headers: {}, ip }, res: { cookie() {}, clearCookie() {} } }) as unknown as TrpcContext;
const adminUser = { id: 1, openId: "owner", name: "Imane", email: "imane@example.com", role: "admin" as const };
const asAdmin = () => appRouter.createCaller(ctx(adminUser, "10.8.0.1"));
let n = 0;
const asPublic = () => appRouter.createCaller(ctx(null, `10.8.1.${++n}`));
const empty = { texts: {}, images: {}, conditions: {}, seo: {} };

const TEMPLATE = `<!doctype html><html><head><title>x</title></head><body></body></html>`;
// A real (tiny) WebP, PNG and JPEG header are enough for the sniffer; the first one is a real file.
const webp = fs.readFileSync("client/public/assets/photo-contact.webp");

let server: Server;
let base = "";
let cookie = "";

async function wipe() {
  const db = (await getDb())!;
  await db.delete(media);
  await db.delete(appAdminTables().appSettings);
  invalidateContentCache();
}

beforeAll(async () => {
  vi.stubEnv("OWNER_EMAIL", "imane@example.com");
  vi.stubEnv("OWNER_PASSWORD_HASH", await hashPassword(OWNER_PW));
  vi.stubEnv("SESSION_SECRET", "s".repeat(48));
  await prepareTestDb();
  await wipe();
  server = createServer(createApp());
  await new Promise<void>(r => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  cookie = `${SESSION_COOKIE}=${await createSessionToken()}`;
});
afterAll(async () => {
  await new Promise(r => server.close(r));
  await wipe();
  vi.unstubAllEnvs();
});

const upload = (body: BodyInit, type: string, headers: Record<string, string> = {}) =>
  fetch(`${base}/api/media`, { method: "POST", headers: { "content-type": type, ...headers }, body });

describe("photo upload", () => {
  it("refuses visitors", async () => {
    expect((await upload(webp, "image/webp")).status).toBe(401);
  });

  it("stores a real image and serves it with long-lived caching", async () => {
    const r = await upload(webp, "image/webp", { cookie });
    expect(r.status).toBe(200);
    const { src } = (await r.json()) as { src: string };
    expect(src).toMatch(/^\/media\/\d+$/);
    const got = await fetch(base + src);
    expect(got.status).toBe(200);
    expect(got.headers.get("content-type")).toBe("image/webp");
    expect(got.headers.get("cache-control")).toContain("immutable");
    expect(got.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await got.arrayBuffer()).equals(webp)).toBe(true);
  });

  it("rejects what is not an image, a mislabelled file, an oversize file and a foreign origin", async () => {
    expect((await upload("<svg onload=alert(1)>", "image/webp", { cookie })).status).toBe(400);
    expect((await upload(Buffer.from("<script>alert(1)</script>"), "image/png", { cookie })).status).toBe(400);
    expect((await upload(webp, "image/png", { cookie })).status).toBe(400); // declared type must match the bytes
    expect((await upload(Buffer.alloc(3.2 * 1024 * 1024), "image/webp", { cookie })).status).toBe(413);
    expect((await upload(webp, "image/webp", { cookie, origin: "https://evil.example" })).status).toBe(403);
  });

  it("answers 404 for unknown or malformed photo addresses", async () => {
    expect((await fetch(`${base}/media/987654`)).status).toBe(404);
    expect((await fetch(`${base}/media/abc`)).status).toBe(404);
    expect((await fetch(`${base}/media/1%20or%201=1`)).status).toBe(404);
  });
});

describe("content editing", () => {
  it("is admin-only to save, public to read", async () => {
    await expect(asPublic().admin.content.save(empty)).rejects.toThrow();
    await expect(asPublic().admin.content.get()).rejects.toThrow();
    expect(await asPublic().content.get()).toMatchObject({ texts: {} });
  });

  it("saves edits, serves them to the public and drops empty ones", async () => {
    await asAdmin().admin.content.save({ ...empty, texts: { "home.hero.lead": "Nouveau texte.", "home.hero.eyebrow": "" } });
    const c = await asPublic().content.get();
    expect(c.texts).toEqual({ "home.hero.lead": "Nouveau texte." });
  });

  it("refuses a photo that was never uploaded", async () => {
    await expect(asAdmin().admin.content.save({ ...empty, images: { contact: { src: "/media/424242" } } })).rejects.toThrow(/photo/i);
  });

  it("keeps used and recent photos, removes old unused ones when saving", async () => {
    const db = (await getDb())!;
    const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000);
    const row = (createdAt: Date) => db.insert(media).values({ mime: "image/webp", data: webp, bytes: webp.length, createdAt }).returning({ id: media.id }).then(r => r[0].id);
    const used = await row(hoursAgo(5)), unusedOld = await row(hoursAgo(5)), unusedFresh = await row(hoursAgo(0));
    await asAdmin().admin.content.save({ ...empty, images: { contact: { src: `/media/${used}` } } });
    const alive = new Set((await db.select({ id: media.id }).from(media)).map(r => r.id));
    expect(alive.has(used)).toBe(true);
    expect(alive.has(unusedFresh)).toBe(true); // may belong to an edit not saved yet
    expect(alive.has(unusedOld)).toBe(false);
  });
});

describe("page rendering with edits", () => {
  it("puts the Google edits in <head> and embeds the content, with markup neutralised", async () => {
    await asAdmin().admin.content.save({
      ...empty,
      seo: { "/contact": { title: "Titre édité", description: "Description éditée pour Google." } },
      conditions: { dyslexie: { lead: "</script><script>alert(1)</script>" } },
    });
    const { status, html } = await renderPage(TEMPLATE, "/contact", "https://cabinet.example");
    expect(status).toBe(200);
    expect(html).toContain("<title>Titre édité</title>");
    expect(html).toContain('content="Description éditée pour Google."');
    expect(html).toContain('<script type="application/json" id="site-content">');
    expect(html).not.toContain("</script><script>alert(1)");
    expect(html).toContain("\\u003c/script>");
  });

  it("still returns a real 404 for unknown paths", async () => {
    expect((await renderPage(TEMPLATE, "/nope", "https://cabinet.example")).status).toBe(404);
  });

  it("escapes < in embedded data", () => {
    expect(injectContent("<head></head>", { ...empty, texts: { a: "<b>" } })).toContain("\\u003cb>");
  });

  it("adds the Search Console tag only when configured with a plausible token", async () => {
    vi.stubEnv("GOOGLE_SITE_VERIFICATION", "abcdefghijklmnopqrstuvwxyz0123456789ABCD");
    expect((await renderPage(TEMPLATE, "/", "https://x.example")).html).toContain('name="google-site-verification"');
    vi.stubEnv("GOOGLE_SITE_VERIFICATION", '"><script>alert(1)</script>');
    expect((await renderPage(TEMPLATE, "/", "https://x.example")).html).not.toContain("google-site-verification");
    vi.stubEnv("GOOGLE_SITE_VERIFICATION", "");
  });
});

describe("owner password", () => {
  const login = (email: string, password: string) => appRouter.createCaller(ctx(null, `10.8.2.${++n}`)).auth.login({ email, password });

  it("changes from the dashboard: old one stops working, new one works", async () => {
    await expect(login("imane@example.com", OWNER_PW)).resolves.toMatchObject({ ok: true });
    await expect(asAdmin().admin.account.changePassword({ current: "mauvais", next: "un nouveau mot de passe" })).rejects.toThrow(/actuel/);
    await expect(asAdmin().admin.account.changePassword({ current: OWNER_PW, next: "court" })).rejects.toThrow();
    await expect(asAdmin().admin.account.changePassword({ current: OWNER_PW, next: OWNER_PW })).rejects.toThrow(/différent/);
    await asAdmin().admin.account.changePassword({ current: OWNER_PW, next: "un nouveau mot de passe" });
    await expect(login("imane@example.com", OWNER_PW)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(login("imane@example.com", "un nouveau mot de passe")).resolves.toMatchObject({ ok: true });
  });

  it("is refused to visitors", async () => {
    await expect(asPublic().admin.account.changePassword({ current: OWNER_PW, next: "un autre mot de passe" })).rejects.toThrow();
  });
});

describe("backup", () => {
  it("exports the data but never the password hash", async () => {
    const data = await asAdmin().admin.backup();
    expect(Object.keys(data)).toEqual(expect.arrayContaining(["bookings", "patients", "sessionNotes", "closures", "settings", "content"]));
    expect(JSON.stringify(data)).not.toContain("scrypt$");
    await expect(asPublic().admin.backup()).rejects.toThrow();
  });
});
