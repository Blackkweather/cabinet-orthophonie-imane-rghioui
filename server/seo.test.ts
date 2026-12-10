import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { injectSeo, siteOrigin } from "./_core/seo";
import { NOT_FOUND_PAGE, PAGES, PRIVATE_PAGES, findPage, headModel, robotsTxt, sitemapXml } from "../shared/seo";

const template = `<!doctype html><html lang="fr"><head><meta charset="UTF-8" /><meta name="description" content="old" /><title>old</title></head><body><div id="root"></div></body></html>`;
const ORIGIN = "https://cabinet.example";

describe("page metadata", () => {
  it("gives every public page a unique title, description and image that exists", () => {
    const titles = new Set(PAGES.map(p => p.title));
    const descriptions = new Set(PAGES.map(p => p.description));
    expect(titles.size).toBe(PAGES.length);
    expect(descriptions.size).toBe(PAGES.length);
    for (const p of PAGES) {
      expect(p.title.length).toBeLessThanOrEqual(62);
      expect(p.description.length).toBeGreaterThanOrEqual(110);
      expect(p.description.length).toBeLessThanOrEqual(165);
      expect(fs.existsSync(path.resolve("client/public" + p.image))).toBe(true);
    }
  });

  it("injects canonical, Open Graph, Twitter and JSON-LD into the shell, replacing the old title", () => {
    const html = injectSeo(template, PAGES[1], ORIGIN);
    expect(html).toContain(`<title>${PAGES[1].title}</title>`);
    expect(html).not.toContain(">old<");
    expect(html).not.toContain('content="old"');
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/approche" />`);
    expect(html).toContain(`property="og:image" content="${ORIGIN}/og/approche.jpg"`);
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('content="index,follow');
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    const types = ld["@graph"].map((n: any) => n["@type"]);
    expect(types).toEqual(["MedicalBusiness", "WebSite", "BreadcrumbList"]);
  });

  it("home has no breadcrumb; private and 404 pages are noindex and carry no structured data", () => {
    expect(headModel(PAGES[0], ORIGIN).url).toBe(`${ORIGIN}/`);
    expect(JSON.stringify(headModel(PAGES[0], ORIGIN).jsonLd)).not.toContain("BreadcrumbList");
    for (const p of [...PRIVATE_PAGES, NOT_FOUND_PAGE]) {
      const html = injectSeo(template, p, ORIGIN);
      expect(html).toContain("noindex,nofollow");
      expect(html).not.toContain("application/ld+json");
    }
  });

  it("escapes page text and keeps JSON-LD from closing its script tag", () => {
    const evil = { ...PAGES[0], title: 'A "quoted" <b>title</b>', description: "x </script><script>alert(1)</script>" };
    const html = injectSeo(template, evil, ORIGIN);
    expect(html).not.toContain("<b>title</b>");
    expect(html).not.toContain("</script><script>alert(1)");
  });

  it("resolves routes with or without a trailing slash, and rejects unknown ones", () => {
    expect(findPage("/contact/")?.path).toBe("/contact");
    expect(findPage("/auth")?.noindex).toBe(true);
    expect(findPage("/nope")).toBeUndefined();
  });
});

describe("sitemap, robots and origin", () => {
  it("lists only indexable pages and hides private areas from robots", () => {
    const xml = sitemapXml(ORIGIN, "2026-01-01");
    for (const p of PAGES) expect(xml).toContain(`${ORIGIN}${p.path === "/" ? "/" : p.path}`);
    expect(xml).not.toContain("/auth");
    expect(xml).not.toContain("/dashboard");
    const robots = robotsTxt(ORIGIN);
    expect(robots).toContain("Disallow: /dashboard");
    expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  });

  it("prefers SITE_URL and refuses a malicious Host header", () => {
    const req = (host: string) => ({ protocol: "https", get: () => host }) as never;
    expect(siteOrigin(req("cabinet.example"))).toBe("https://cabinet.example");
    expect(siteOrigin(req('evil.com"><script>'))).toBe("http://localhost");
    process.env.SITE_URL = "https://real.example/";
    expect(siteOrigin(req("evil.com"))).toBe("https://real.example");
    delete process.env.SITE_URL;
  });
});
