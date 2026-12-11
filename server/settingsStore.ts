import { and, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { appSettings, closures as closuresTable } from "../drizzle/schema";
import {
  CABINET, DEFAULT_SCHEDULE, isDateStr, isTimeStr, nowInCabinet, toMinutes,
  type ClosureDef, type Hours, type ScheduleConfig, type ServiceDef,
} from "../shared/booking";
import { getDb } from "./db";

export type ContactSettings = {
  phone: string;
  whatsapp: string;
  email: string;
  streetAddress: string;
  mapsUrl: string;
  /** Show the opening hours on the public contact page. */
  showHours: boolean;
};

export type Settings = Omit<ScheduleConfig, "closures"> & { contact: ContactSettings };

export const DEFAULT_SETTINGS: Settings = {
  hours: DEFAULT_SCHEDULE.hours,
  services: DEFAULT_SCHEDULE.services,
  minLeadMinutes: DEFAULT_SCHEDULE.minLeadMinutes,
  horizonDays: DEFAULT_SCHEDULE.horizonDays,
  maxUpcomingPerPhone: DEFAULT_SCHEDULE.maxUpcomingPerPhone,
  contact: {
    phone: CABINET.phone, whatsapp: CABINET.whatsapp, email: CABINET.email,
    streetAddress: CABINET.streetAddress, mapsUrl: CABINET.mapsUrl, showHours: CABINET.showHours,
  },
};

// ── validation ──────────────────────────────────────────────────────────────

const timeStr = z.string().refine(isTimeStr, "Heure invalide (pas de 30 minutes)");

const dayWindows = z
  .array(z.tuple([timeStr, timeStr]))
  .max(4, "4 plages maximum par jour")
  .superRefine((windows, ctx) => {
    let last = -1;
    for (const [a, b] of windows) {
      if (toMinutes(a) >= toMinutes(b)) ctx.addIssue({ code: "custom", message: `La plage ${a}–${b} est invalide : l’ouverture doit précéder la fermeture.` });
      if (toMinutes(a) < last) ctx.addIssue({ code: "custom", message: "Les plages d’une journée ne doivent pas se chevaucher." });
      last = Math.max(last, toMinutes(b));
    }
  });

const hoursSchema = z
  .record(z.string(), dayWindows)
  .transform((rec, ctx): Hours => {
    const out: Hours = {};
    for (let d = 0; d <= 6; d++) out[d] = (rec[String(d)] as Array<[string, string]> | undefined) ?? [];
    for (const k of Object.keys(rec)) if (!/^[0-6]$/.test(k)) ctx.addIssue({ code: "custom", message: "Jour invalide" });
    return out;
  });

const serviceSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]{2,32}$/, "Identifiant de service invalide"),
  label: z.string().trim().min(1, "Nom du service requis").max(60),
  detail: z.string().trim().max(120).default(""),
  durationMin: z.number().int().min(30).max(240).refine(n => n % 30 === 0, "La durée doit être un multiple de 30 minutes"),
  active: z.boolean(),
});

const contactSchema = z.object({
  phone: z.string().trim().max(30),
  whatsapp: z.string().trim().max(20).regex(/^\d*$/, "WhatsApp : chiffres uniquement, avec l’indicatif (ex. 212666883530)"),
  email: z.string().trim().max(320).refine(v => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email invalide"),
  streetAddress: z.string().trim().max(200),
  mapsUrl: z.string().trim().max(500).refine(v => v === "" || /^https?:\/\//i.test(v), "Le lien doit commencer par http(s)://"),
  showHours: z.boolean(),
});

export const settingsSchema = z
  .object({
    hours: hoursSchema,
    services: z.array(serviceSchema).min(1, "Gardez au moins un service").max(12),
    minLeadMinutes: z.number().int().min(0).max(4320),
    horizonDays: z.number().int().min(1).max(180),
    maxUpcomingPerPhone: z.number().int().min(1).max(20),
    contact: contactSchema,
  })
  .superRefine((v, ctx) => {
    const ids = new Set<string>();
    for (const s of v.services) {
      if (ids.has(s.id)) ctx.addIssue({ code: "custom", message: "Deux services ont le même identifiant." });
      ids.add(s.id);
    }
    if (!v.services.some(s => s.active)) ctx.addIssue({ code: "custom", message: "Activez au moins un service." });
  });

export const closureSchema = z
  .object({
    startDate: z.string().refine(isDateStr, "Date de début invalide"),
    endDate: z.string().refine(isDateStr, "Date de fin invalide"),
    startTime: timeStr.nullable(),
    endTime: timeStr.nullable(),
    reason: z.string().trim().max(160).nullish().transform(v => v || null),
  })
  .superRefine((v, ctx) => {
    if (v.endDate < v.startDate) ctx.addIssue({ code: "custom", message: "La date de fin précède la date de début." });
    if ((v.startTime === null) !== (v.endTime === null)) ctx.addIssue({ code: "custom", message: "Indiquez les deux heures, ou aucune pour fermer la journée entière." });
    if (v.startTime && v.endTime && toMinutes(v.startTime) >= toMinutes(v.endTime)) ctx.addIssue({ code: "custom", message: "L’heure de fin doit suivre l’heure de début." });
    if (v.startTime && v.startDate !== v.endDate) ctx.addIssue({ code: "custom", message: "Une plage horaire ne peut concerner qu’une seule journée." });
  });

// ── storage ─────────────────────────────────────────────────────────────────

const KEY = "config";
let cache: { at: number; value: Settings } | null = null;
const TTL_MS = 5000;

function merge(stored: Partial<Settings> | null): Settings {
  if (!stored) return DEFAULT_SETTINGS;
  return {
    hours: stored.hours ?? DEFAULT_SETTINGS.hours,
    services: stored.services?.length ? stored.services : DEFAULT_SETTINGS.services,
    minLeadMinutes: stored.minLeadMinutes ?? DEFAULT_SETTINGS.minLeadMinutes,
    horizonDays: stored.horizonDays ?? DEFAULT_SETTINGS.horizonDays,
    maxUpcomingPerPhone: stored.maxUpcomingPerPhone ?? DEFAULT_SETTINGS.maxUpcomingPerPhone,
    contact: { ...DEFAULT_SETTINGS.contact, ...(stored.contact ?? {}) },
  };
}

/** Current settings. Without a database (unit tests) the built-in defaults apply. */
export async function getSettings(): Promise<Settings> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const db = await getDb();
  if (!db) return DEFAULT_SETTINGS;
  const [row] = await db.select().from(appSettings).where(eq(appSettings.key, KEY)).limit(1);
  let stored: Partial<Settings> | null = null;
  if (row) {
    try { stored = JSON.parse(row.value); } catch { stored = null; }
  }
  const value = merge(stored);
  cache = { at: Date.now(), value };
  return value;
}

export async function saveSettings(next: Settings): Promise<Settings> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  const value = JSON.stringify(next);
  await db.insert(appSettings).values({ key: KEY, value }).onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: new Date() } });
  cache = { at: Date.now(), value: next };
  return next;
}

export async function listClosures(opts: { includePast?: boolean } = {}): Promise<Array<ClosureDef & { id: number }>> {
  const db = await getDb();
  if (!db) return [];
  const rows = opts.includePast
    ? await db.select().from(closuresTable)
    : await db.select().from(closuresTable).where(gte(closuresTable.endDate, nowInCabinet().date));
  return rows
    .map(r => ({ id: r.id, startDate: r.startDate, endDate: r.endDate, startTime: r.startTime, endTime: r.endTime, reason: r.reason }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || (a.startTime ?? "").localeCompare(b.startTime ?? ""));
}

/** Everything the slot calculation needs. */
export async function getSchedule(): Promise<ScheduleConfig> {
  const [s, closures] = await Promise.all([getSettings(), listClosures()]);
  return { hours: s.hours, services: s.services, minLeadMinutes: s.minLeadMinutes, horizonDays: s.horizonDays, maxUpcomingPerPhone: s.maxUpcomingPerPhone, closures };
}

export async function addClosure(c: Omit<ClosureDef, "id">) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  const [row] = await db.insert(closuresTable).values({ ...c, reason: c.reason ?? null }).returning({ id: closuresTable.id });
  return row.id;
}

export async function removeClosure(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  await db.delete(closuresTable).where(and(eq(closuresTable.id, id)));
}

export function invalidateSettingsCache() { cache = null; }
export type { ServiceDef };
