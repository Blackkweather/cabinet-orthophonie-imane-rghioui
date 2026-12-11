import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { readSessionUser } from "./session";
import { throttled } from "./rateLimit";
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, getMedia, saveMedia, sniffImage } from "../mediaStore";

/** The API and security headers, without any frontend serving or listening socket. */
export function createApp() {
  const app = express();
  const isProd = process.env.NODE_ENV === "production";
  app.disable("x-powered-by");
  // One reverse proxy sits in front in production; this makes req.ip the real client address
  // (used by the booking rate limiter) instead of a spoofable X-Forwarded-For header.
  if (isProd) app.set("trust proxy", 1);
  app.use((_req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    });
    if (isProd) {
      res.set({
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        "Content-Security-Policy": [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline'", // React inline style props (parallax transforms)
          "img-src 'self' data: blob:",
          "font-src 'self' data:",
          "connect-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
          "frame-ancestors 'self'",
        ].join("; "),
      });
    }
    next();
  });
  // Booking and auth payloads are tiny; a large limit only helps denial-of-service.
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ limit: "100kb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  // Photos uploaded from the dashboard. The id is part of the URL, so a replaced photo gets a new address
  // and the old one can be cached for good.
  app.get("/media/:id", async (req, res) => {
    const id = /^\d{1,9}$/.test(req.params.id) ? Number(req.params.id) : 0;
    const m = id ? await getMedia(id).catch(() => null) : null;
    if (!m) return res.status(404).type("text/plain").send("Not found");
    res.set({
      "Content-Type": m.mime,
      "Content-Length": String(m.data.length),
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "Content-Disposition": "inline",
    });
    res.send(m.data);
  });
  app.post("/api/media", express.raw({ type: [...IMAGE_TYPES], limit: MAX_UPLOAD_BYTES }), async (req, res) => {
    const fail = (status: number, error: string) => res.status(status).json({ error });
    const user = await readSessionUser(req);
    if (!user) return fail(401, "Connexion requise.");
    // A browser always sends Origin on a cross-site POST; refuse anything not coming from this site.
    const origin = req.get("origin");
    if (origin && new URL(origin).host !== req.get("host")) return fail(403, "Origine refusée.");
    if (throttled(`upload:${req.ip ?? "unknown"}`, 60, 60 * 60 * 1000)) return fail(429, "Trop d’envois. Réessayez plus tard.");
    const body = req.body;
    if (!Buffer.isBuffer(body) || body.length === 0) return fail(400, "Aucune image reçue (formats acceptés : WebP, JPEG, PNG).");
    const type = sniffImage(body);
    if (!type || type !== req.get("content-type")?.split(";")[0].trim()) return fail(400, "Ce fichier n’est pas une image valide.");
    try {
      const id = await saveMedia(type, body);
      res.json({ src: `/media/${id}` });
    } catch (e) {
      console.error("[Media] upload failed:", (e as Error).message);
      fail(503, "Impossible d’enregistrer la photo pour le moment.");
    }
  });
  // express.raw reports an oversized body as an error; answer in JSON instead of an HTML error page.
  app.use((err: { type?: string }, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err?.type === "entity.too.large" && req.path === "/api/media") return res.status(413).json({ error: "Photo trop lourde (3 Mo maximum)." });
    next(err);
  });
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  return app;
}
