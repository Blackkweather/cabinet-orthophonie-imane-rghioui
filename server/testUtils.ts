// Test helpers: the tables the dashboard tests clean up, and a ready-to-use database.
import { appSettings, bookingCells, bookings, closures, patients, sessionNotes } from "../drizzle/schema";
import { getDb } from "./db";

export const appAdminTables = () => ({ appSettings, bookingCells, bookings, closures, patients, sessionNotes });

/** Without TEST_DATABASE_URL the tests run on an in-memory Postgres (PGlite): nothing to install. */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || "pglite://memory";

/** Points the app at the test database and applies the migrations to it. */
export async function prepareTestDb() {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  const db = (await getDb())!;
  if (TEST_DATABASE_URL.startsWith("pglite://")) {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    await migrate(db as never, { migrationsFolder: "drizzle" });
  } else {
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(db, { migrationsFolder: "drizzle" });
  }
}
