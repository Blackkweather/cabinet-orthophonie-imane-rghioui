import { defineConfig } from "drizzle-kit";

// `drizzle-kit generate` only reads the schema; the URL matters for push/studio.
export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "postgresql://localhost/imane" },
});
