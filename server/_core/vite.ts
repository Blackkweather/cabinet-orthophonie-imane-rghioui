import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";
import { injectSeo, registerSeoFiles, siteOrigin } from "./seo";
import { NOT_FOUND_PAGE, findPage } from "../../shared/seo";

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    // Keep the file-serving limits of vite.config.ts; only the options above differ here.
    server: { ...viteConfig.server, ...serverOptions },
    appType: "custom",
  });

  registerSeoFiles(app);
  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const transformed = await vite.transformIndexHtml(url, template);
      const known = findPage(req.baseUrl || req.path);
      const page = injectSeo(transformed, known ?? NOT_FOUND_PAGE, siteOrigin(req));
      res.status(known ? 200 : 404).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  registerSeoFiles(app);

  const indexPath = path.resolve(distPath, "index.html");
  const template = () => fs.readFileSync(indexPath, "utf-8");
  // Page routes are answered here, before static files, so index.html always carries the right metadata.
  app.get("*", (req, res, next) => {
    if (path.extname(req.path) || req.path.startsWith("/api/")) return next();
    const known = findPage(req.path);
    res
      .status(known ? 200 : 404)
      .set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" })
      .send(injectSeo(template(), known ?? NOT_FOUND_PAGE, siteOrigin(req)));
  });

  app.use(
    express.static(distPath, {
      index: false,
      maxAge: "1h",
      // Vite fingerprints everything in /assets/<name>-<hash>.js|css, so those files never change.
      setHeaders(res, file) {
        if (/[\\/]assets[\\/].+-[A-Za-z0-9_-]{8}\.(js|css)$/.test(file)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    }),
  );
  // Anything left is a missing file (an asset path with an extension).
  app.use((_req, res) => res.status(404).type("text/plain").send("Not found"));
}
