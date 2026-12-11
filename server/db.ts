import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../drizzle/schema";

export type Db = NodePgDatabase<typeof schema>;

/**
 * DATABASE_URL is a Postgres connection string (Neon, or any Postgres).
 * For local development and tests, "pglite://memory" or "pglite://./.data/pglite" runs a real
 * Postgres engine inside Node: nothing to install, nothing to start.
 */
const CONNECTION_LOST_CODES = new Set(["ECONNRESET", "EPIPE", "ETIMEDOUT", "57P01", "57P02", "57P03", "08006", "08003"]);

function isConnectionLost(error: unknown): boolean {
  let e: any = error;
  for (let i = 0; e && i < 3; i++, e = e.cause) {
    if (typeof e.code === "string" && CONNECTION_LOST_CODES.has(e.code)) return true;
    if (typeof e.message === "string" && /Connection terminated|terminating connection/i.test(e.message)) return true;
  }
  return false;
}

function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { text?: unknown } | null)?.text;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

function createPgDb(uri: string): Db {
  const pool = new pg.Pool({
    connectionString: uri,
    // Serverless: every instance has its own pool, so keep it small (DB_POOL_SIZE).
    max: Number(process.env.DB_POOL_SIZE) || 10,
    // A scaled-to-zero database can take a moment to wake up.
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 20_000,
  });
  // An idle client dropped by the server must not crash the process.
  pool.on("error", error => console.warn("[Database] idle client error:", error.message));

  // Retry a read once on another connection when its connection was lost.
  // Writes are not retried: a lost connection cannot tell whether they applied.
  const run = pool.query.bind(pool) as (...args: unknown[]) => Promise<unknown>;
  Object.assign(pool, {
    query: async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    },
  });
  return drizzle(pool, { schema });
}

async function createPgliteDb(uri: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
  const target = uri.slice("pglite://".length);
  const inMemory = target === "memory" || target === "";
  if (!inMemory) (await import("node:fs")).mkdirSync(target, { recursive: true });
  const client = new PGlite(inMemory ? undefined : target);
  return drizzlePglite(client, { schema }) as unknown as Db;
}

let _db: Promise<Db | null> | null = null;
let _url = "";

// Created lazily and once per URL, so local tooling can run without a database.
export async function getDb(): Promise<Db | null> {
  const url = process.env.DATABASE_URL ?? "";
  if (!url) return null;
  if (!_db || _url !== url) {
    _url = url;
    _db = (async () => {
      try {
        return url.startsWith("pglite://") ? await createPgliteDb(url) : createPgDb(url);
      } catch (error) {
        console.warn("[Database] Failed to connect:", error);
        return null;
      }
    })();
  }
  return _db;
}
