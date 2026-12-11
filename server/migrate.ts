// Applies the SQL migrations in ./drizzle. Run before the server starts (Vercel build, Dockerfile, compose).
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[migrate] DATABASE_URL is not set.");
  process.exit(1);
}

if (url.startsWith("pglite://")) {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const target = url.slice("pglite://".length);
  const inMemory = target === "memory" || target === "";
  if (!inMemory) (await import("node:fs")).mkdirSync(target, { recursive: true });
  const client = new PGlite(inMemory ? undefined : target);
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  await client.close();
  console.log("[migrate] database is up to date.");
} else {
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { migrate } = await import("drizzle-orm/node-postgres/migrator");
  // The database may be starting or waking up: retry for about a minute.
  for (let attempt = 1; ; attempt++) {
    const pool = new pg.Pool({ connectionString: url, max: 1, connectionTimeoutMillis: 15_000 });
    try {
      await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
      console.log("[migrate] database is up to date.");
      await pool.end();
      break;
    } catch (e) {
      await pool.end().catch(() => undefined);
      if (attempt >= 8) {
        console.error("[migrate] failed:", e);
        process.exit(1);
      }
      console.warn(`[migrate] attempt ${attempt} failed, retrying…`, (e as Error).message);
      await new Promise(r => setTimeout(r, 4000));
    }
  }
}
