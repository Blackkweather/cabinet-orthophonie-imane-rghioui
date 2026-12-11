import { eq, inArray, lt, and, notInArray } from "drizzle-orm";
import { media } from "../drizzle/schema";
import { getDb } from "./db";

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
export const IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

/** Identifies an image by its first bytes. The declared Content-Type is never trusted on its own. */
export function sniffImage(b: Buffer): ImageType | null {
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  return null;
}

export async function saveMedia(mime: ImageType, data: Buffer): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  const [row] = await db.insert(media).values({ mime, data, bytes: data.length }).returning({ id: media.id });
  return row.id;
}

export async function getMedia(id: number): Promise<{ mime: string; data: Buffer } | null> {
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select({ mime: media.mime, data: media.data }).from(media).where(eq(media.id, id)).limit(1);
  return row ? { mime: row.mime, data: Buffer.from(row.data) } : null;
}

/**
 * Removes photos no longer used by the site. Photos uploaded within the last hour are kept:
 * they may belong to an edit that has not been saved yet.
 */
export async function deleteUnusedMedia(inUse: Set<number>): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const cutoff = new Date(Date.now() - 60 * 60 * 1000);
  const where = inUse.size ? and(lt(media.createdAt, cutoff), notInArray(media.id, [...inUse])) : lt(media.createdAt, cutoff);
  const gone = await db.delete(media).where(where).returning({ id: media.id });
  return gone.length;
}

export async function mediaExists(ids: number[]): Promise<Set<number>> {
  const db = await getDb();
  if (!db || !ids.length) return new Set();
  const rows = await db.select({ id: media.id }).from(media).where(inArray(media.id, ids));
  return new Set(rows.map(r => r.id));
}
