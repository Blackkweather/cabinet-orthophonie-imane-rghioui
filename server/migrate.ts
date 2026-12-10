// Applies the SQL migrations in ./drizzle. Run before the server starts (see Dockerfile / docker-compose).
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[migrate] DATABASE_URL is not set.");
  process.exit(1);
}

// The database container may still be starting: retry for about a minute.
for (let attempt = 1; ; attempt++) {
  const conn = await mysql.createConnection(url).catch(e => e as Error);
  if (!(conn instanceof Error)) {
    try {
      await migrate(drizzle(conn), { migrationsFolder: "drizzle" });
      console.log("[migrate] database is up to date.");
      await conn.end();
      break;
    } catch (e) {
      console.error("[migrate] failed:", e);
      await conn.end().catch(() => undefined);
      process.exit(1);
    }
  }
  if (attempt >= 20) {
    console.error("[migrate] database unreachable:", conn.message);
    process.exit(1);
  }
  await new Promise(r => setTimeout(r, 3000));
}
