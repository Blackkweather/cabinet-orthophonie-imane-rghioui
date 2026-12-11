// Vercel entry point: the same Express app, answering the API and the HTML pages.
// Static files (/assets, images, favicon) are served by Vercel's CDN before this function runs.
import { createApp } from "./_core/app";
import { registerSeoFiles, sendPage } from "./_core/seo";
// The built index.html, embedded at build time (esbuild text loader) so no file is read at runtime.
import template from "../dist/template.html";

const app = createApp();
registerSeoFiles(app);
app.get("*", (req, res, next) => { sendPage(req, res, template).catch(next); });

export default app;
