// Vercel entry point: the same Express app, answering the API and the HTML pages.
// Static files (/assets, images, favicon) are served by Vercel's CDN before this function runs.
import { createApp } from "./_core/app";
import { injectSeo, registerSeoFiles, siteOrigin } from "./_core/seo";
import { NOT_FOUND_PAGE, findPage } from "../shared/seo";
// The built index.html, embedded at build time (esbuild text loader) so no file is read at runtime.
import template from "../dist/template.html";

const app = createApp();
registerSeoFiles(app);
app.get("*", (req, res) => {
  const known = findPage(req.path);
  res
    .status(known ? 200 : 404)
    .set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" })
    .send(injectSeo(template, known ?? NOT_FOUND_PAGE, siteOrigin(req)));
});

export default app;
