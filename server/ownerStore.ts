import { eq } from "drizzle-orm";
import { appSettings } from "../drizzle/schema";
import { ENV } from "./_core/env";
import { getDb } from "./db";

const KEY = "owner";

/**
 * The password hash in force. A password changed from the dashboard is stored in the database and
 * wins; until then (and if the database is unreachable) the OWNER_PASSWORD_HASH setting applies.
 */
export async function getOwnerHash(): Promise<string> {
  try {
    const db = await getDb();
    if (db) {
      const [row] = await db.select().from(appSettings).where(eq(appSettings.key, KEY)).limit(1);
      const hash = row ? (JSON.parse(row.value) as { passwordHash?: unknown }).passwordHash : undefined;
      if (typeof hash === "string" && hash.startsWith("scrypt$")) return hash;
    }
  } catch (e) {
    console.warn("[Owner] could not read the stored password:", (e as Error).message);
  }
  return ENV.ownerPasswordHash;
}

export async function setOwnerHash(passwordHash: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  const value = JSON.stringify({ passwordHash });
  await db.insert(appSettings).values({ key: KEY, value }).onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: new Date() } });
}
