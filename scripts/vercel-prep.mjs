// After `vite build`: move index.html out of the static output so Vercel does not serve it as-is.
// The function injects per-page SEO into it instead (see server/vercel.ts).
import { renameSync } from "node:fs";
renameSync("dist/public/index.html", "dist/template.html");
