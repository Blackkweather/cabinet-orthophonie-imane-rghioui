import type { Express, Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { NOT_FOUND_PAGE, findPage, headModel, robotsTxt, sitemapXml, type PageSeo } from "../../shared/seo";

const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The public origin used in canonical links, share tags and the sitemap.
 * Set SITE_URL in production. The request host is only a fallback and is validated,
 * so a forged Host header can't plant arbitrary links in the page.
 */
export function siteOrigin(req: Pick<Request, "protocol" | "get">): string {
  const configured = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  const host = req.get("host") ?? "localhost";
  return /^[a-z0-9.-]+(:\d{1,5})?$/i.test(host) ? `${req.protocol}://${host}` : "http://localhost";
}

/** Replace the template's title/description and add canonical, social and structured-data tags. */
export function injectSeo(html: string, page: PageSeo, origin: string): string {
  const model = headModel(page, origin);
  const tags = [
    `<link rel="canonical" href="${escAttr(model.url)}" />`,
    ...model.meta.map(([attr, key, value]) => `<meta ${attr}="${key}" content="${escAttr(value)}" />`),
    model.jsonLd ? `<script type="application/ld+json">${JSON.stringify(model.jsonLd).replace(/</g, "\\u003c")}</script>` : "",
  ].filter(Boolean).join("\n    ");
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escAttr(model.title)}</title>`)
    .replace(/\s*<meta name="description"[^>]*>/, "")
    .replace("</head>", `    ${tags}\n  </head>`);
}

/** Registers /sitemap.xml and /robots.txt. Call before static file serving. */
export function registerSeoFiles(app: Express) {
  const lastmod = new Date().toISOString().slice(0, 10);
  app.get("/sitemap.xml", (req, res) => {
    res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(sitemapXml(siteOrigin(req), lastmod));
  });
  app.get("/robots.txt", (req, res) => {
    res.type("text/plain").set("Cache-Control", "public, max-age=3600").send(robotsTxt(siteOrigin(req)));
  });
}

/** Serves the SPA shell with per-page metadata. Unknown paths get a real 404 status. */
export function sendPage(req: Request, res: Response, template: string) {
  const known = findPage(req.path);
  const page = known ?? NOT_FOUND_PAGE;
  res
    .status(known ? 200 : 404)
    .set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" })
    .send(injectSeo(template, page, siteOrigin(req)));
}

export const readTemplate = (file: string) => fs.readFileSync(path.resolve(file), "utf-8");
