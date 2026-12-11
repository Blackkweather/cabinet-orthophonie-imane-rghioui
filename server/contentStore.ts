import { eq } from "drizzle-orm";
import { appSettings } from "../drizzle/schema";
import { EMPTY_CONTENT, parseContent, type SiteContent } from "../shared/content";
import { getDb } from "./db";

const KEY = "content";
const TTL_MS = 5_000;
let cache: { at: number; value: SiteContent } | null = null;

/** The cabinet's edits (texts, photos, Google titles). Empty when nothing was changed or there is no database. */
export async function getContent(): Promise<SiteContent> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const db = await getDb();
  if (!db) return EMPTY_CONTENT;
  let value = EMPTY_CONTENT;
  try {
    const [row] = await db.select().from(appSettings).where(eq(appSettings.key, KEY)).limit(1);
    if (row) value = parseContent(JSON.parse(row.value));
  } catch (e) {
    // A page must still render if this record is unreadable: fall back to the built-in wording.
    console.warn("[Content] could not read stored content:", (e as Error).message);
  }
  cache = { at: Date.now(), value };
  return value;
}

export async function saveContent(next: SiteContent): Promise<SiteContent> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  const value = JSON.stringify(next);
  await db.insert(appSettings).values({ key: KEY, value }).onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: new Date() } });
  cache = { at: Date.now(), value: next };
  return next;
}

export function invalidateContentCache() { cache = null; }
