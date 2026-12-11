/**
 * Booking rules shared by the server (source of truth) and the client (display).
 *
 * All dates/times are wall-clock values in the cabinet's timezone, stored as
 * plain strings ("2026-06-18", "10:30"). We never convert through UTC, so a
 * booking can't drift by an hour when the server and browser disagree on a zone.
 */

export const CABINET = {
  name: "Cabinet d’Orthophonie Imane Rghioui",
  timeZone: "Africa/Casablanca",
  /** International format without "+", e.g. "212600000000". Empty hides the WhatsApp button. */
  whatsapp: "212666883530" as string,
  // Public contact details. Anything left empty is simply not shown anywhere (page, footer, search markup).
  phone: "06 66 88 35 30" as string,          // e.g. "+212 5 39 00 00 00"
  email: "orthophonie.nasr@gmail.com" as string,
  streetAddress: "Quartier Nasr, rue 15, N°18, 2ème étage, Bureau N°8 (Dar Moulgna), Tanger" as string,  // e.g. "12 rue X, Tanger 90000"
  mapsUrl: "" as string,        // link to the Google Maps / OpenStreetMap listing
  /** Show the opening hours publicly once they are confirmed to be right (the booking system already enforces them). */
  showHours: false as boolean,
  /** CNDP declaration or authorization number, shown in the privacy policy when set. */
  cndpNumber: "" as string,
  /** Minimum notice before a slot can be booked. */
  minLeadMinutes: 180,
  /** How far ahead patients can book. */
  horizonDays: 28,
  /** Grid step: every booking occupies whole 30-minute cells. */
  cellMinutes: 30,
  /** Max upcoming confirmed bookings per phone number (anti-abuse). */
  maxUpcomingPerPhone: 2,
} as const;

/** Opening windows per weekday (0 = Sunday). ASSUMPTION: edit to the real hours. */
export const OPENING_HOURS: Record<number, Array<[string, string]>> = {
  0: [],
  1: [["09:00", "13:00"], ["15:00", "19:00"]],
  2: [["09:00", "13:00"], ["15:00", "19:00"]],
  3: [["09:00", "13:00"], ["15:00", "19:00"]],
  4: [["09:00", "13:00"], ["15:00", "19:00"]],
  5: [["09:00", "13:00"], ["15:00", "19:00"]],
  6: [["09:00", "13:00"]],
};

export const SERVICES = [
  { id: "bilan", label: "Bilan initial", detail: "Première évaluation complète", durationMin: 60 },
  { id: "suivi", label: "Séance de suivi", detail: "Pour les patients déjà suivis", durationMin: 30 },
  { id: "parents", label: "Entretien avec les parents", detail: "Un premier échange pour comprendre le besoin", durationMin: 30 },
] as const;

export type ServiceDef = { id: string; label: string; detail: string; durationMin: number; active: boolean };
export type Hours = Record<number, Array<[string, string]>>;
/** A period when the cabinet cannot be booked. Both times null = whole day(s). */
export type ClosureDef = { id?: number; startDate: string; endDate: string; startTime: string | null; endTime: string | null; reason?: string | null };

/** Everything the slot calculation depends on. Stored in the database and editable from the dashboard. */
export type ScheduleConfig = {
  hours: Hours;
  services: ServiceDef[];
  minLeadMinutes: number;
  horizonDays: number;
  maxUpcomingPerPhone: number;
  closures: ClosureDef[];
};

export const DEFAULT_SCHEDULE: ScheduleConfig = {
  hours: OPENING_HOURS,
  services: SERVICES.map(s => ({ ...s, active: true })),
  minLeadMinutes: CABINET.minLeadMinutes,
  horizonDays: CABINET.horizonDays,
  maxUpcomingPerPhone: CABINET.maxUpcomingPerPhone,
  closures: [],
};

export type ServiceId = (typeof SERVICES)[number]["id"];


export function getService(id: string, services: readonly ServiceDef[] = DEFAULT_SCHEDULE.services) {
  return services.find(s => s.id === id);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):(00|30)$/;

export const isDateStr = (v: string) => {
  if (!DATE_RE.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};
export const isTimeStr = (v: string) => TIME_RE.test(v);

export const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
export const fromMinutes = (n: number) =>
  `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export const weekdayOf = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

/** Current wall-clock date and minutes-since-midnight in the cabinet's timezone. */
export function nowInCabinet(now: Date = new Date()): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CABINET.timeZone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find(p => p.type === t)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** The 30-minute cells ("09:00", "09:30", ...) a booking starting at `time` occupies. */
export function cellsFor(time: string, durationMin: number): string[] {
  const start = toMinutes(time);
  const out: string[] = [];
  for (let t = start; t < start + durationMin; t += CABINET.cellMinutes) out.push(fromMinutes(t));
  return out;
}

export const cellKey = (date: string, time: string) => `${date}T${time}`;

/** True when [startMin, endMin) on `date` touches a closure. */
export function isClosed(date: string, startMin: number, endMin: number, closures: readonly ClosureDef[]): boolean {
  return closures.some(c => {
    if (date < c.startDate || date > c.endDate) return false;
    if (!c.startTime || !c.endTime) return true;
    return startMin < toMinutes(c.endTime) && endMin > toMinutes(c.startTime);
  });
}

/**
 * Bookable start times for one day.
 * `taken` holds cell keys ("2026-06-18T10:30") already reserved.
 */
export function slotsForDay(
  date: string,
  serviceId: string,
  taken: ReadonlySet<string>,
  now: Date = new Date(),
  cfg: ScheduleConfig = DEFAULT_SCHEDULE,
): string[] {
  const service = getService(serviceId, cfg.services);
  if (!service || !service.active || !isDateStr(date)) return [];

  const today = nowInCabinet(now);
  const lastDay = addDays(today.date, cfg.horizonDays);
  if (date < today.date || date > lastDay) return [];

  const earliest = date === today.date ? today.minutes + cfg.minLeadMinutes : -1;
  const slots: string[] = [];

  for (const [open, close] of cfg.hours[weekdayOf(date)] ?? []) {
    const closeMin = toMinutes(close);
    for (let t = toMinutes(open); t + service.durationMin <= closeMin; t += CABINET.cellMinutes) {
      if (t < earliest) continue;
      if (isClosed(date, t, t + service.durationMin, cfg.closures)) continue;
      const free = cellsFor(fromMinutes(t), service.durationMin).every(c => !taken.has(cellKey(date, c)));
      if (free) slots.push(fromMinutes(t));
    }
  }
  return slots;
}

/** Normalise a phone number to "+" and digits, or null when it can't be a phone number. */
export function normalizePhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s().-]/g, "");
  if (!/^\+?\d{8,15}$/.test(cleaned)) return null;
  return cleaned;
}

const REF_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O/1/I/L
export function formatRef(chars: string) {
  return `IR-${chars}`;
}
export { REF_ALPHABET };

export function formatLongDate(date: string, locale = "fr-FR"): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, {
    weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Calendar file with floating local time pinned to the cabinet's timezone. */
export function buildIcs(b: { ref: string; date: string; time: string; durationMin: number; label: string }): string {
  const stamp = (date: string, time: string) => `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;
  const endMin = toMinutes(b.time) + b.durationMin;
  const nowStamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cabinet Imane Rghioui//Booking//FR",
    "BEGIN:VEVENT",
    `UID:${b.ref}@cabinet-imane-rghioui`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;TZID=${CABINET.timeZone}:${stamp(b.date, b.time)}`,
    `DTEND;TZID=${CABINET.timeZone}:${stamp(b.date, fromMinutes(endMin))}`,
    `SUMMARY:${b.label} – ${CABINET.name}`,
    `DESCRIPTION:Référence ${b.ref}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

const DAY_NAMES = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
/** Human-readable opening hours, Monday first, e.g. "Lundi : 09:00–13:00 et 15:00–19:00". */
export function openingHoursLines(hours: Hours = OPENING_HOURS): string[] {
  return [1, 2, 3, 4, 5, 6, 0].map(d => {
    const w = hours[d] ?? [];
    return `${DAY_NAMES[d]} : ${w.length ? w.map(([a, b]) => `${a}–${b}`).join(" et ") : "fermé"}`;
  });
}
