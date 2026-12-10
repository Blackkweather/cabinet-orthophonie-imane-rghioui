// Dashboard back-end against a real MySQL. Skipped unless TEST_DATABASE_URL is set.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appAdminTables } from "./testUtils";
import { addDays, nowInCabinet, weekdayOf } from "../shared/booking";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { invalidateSettingsCache } from "./settingsStore";
import { appRouter } from "./routers";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const ctx = (user: TrpcContext["user"], ip: string) =>
  ({ user, req: { headers: {}, ip }, res: { cookie() {}, clearCookie() {} } }) as unknown as TrpcContext;
const adminUser = { id: 1, openId: "owner", name: "Imane", email: "o@x.y", role: "admin" as const };
const asAdmin = () => appRouter.createCaller(ctx(adminUser, "10.9.0.1"));
let ipn = 0;
const asPublic = () => appRouter.createCaller(ctx(null, `10.9.1.${++ipn}`));

function weekday(offset = 5) {
  let d = addDays(nowInCabinet().date, offset);
  while (weekdayOf(d) === 0 || weekdayOf(d) === 6) d = addDays(d, 1);
  return d;
}
const person = (over = {}) => ({ fullName: "Sara Alaoui", phone: "06 12 34 56 78", ...over });

async function wipe() {
  const t = appAdminTables();
  const db = (await getDb())!;
  for (const table of [t.bookingCells, t.bookings, t.sessionNotes, t.patients, t.closures, t.appSettings]) await db.delete(table);
  invalidateSettingsCache();
}

describe.skipIf(!url)("Admin dashboard (MySQL)", () => {
  beforeAll(wipe);
  afterAll(wipe);

  it("refuses visitors and non-admin users on every admin procedure", async () => {
    await expect(asPublic().admin.bookings.list({ from: "2030-01-01", to: "2030-01-02" })).rejects.toThrow();
    await expect(asPublic().admin.settings.get()).rejects.toThrow();
    await expect(asPublic().admin.patients.delete({ id: 1 })).rejects.toThrow();
  });

  it("creates, edits, moves, closes, cancels, restores and deletes a booking", async () => {
    const a = asAdmin();
    const date = weekday();
    const { id } = await a.admin.bookings.create({ serviceId: "suivi", date, time: "10:00", ...person(), adminNote: "premier contact" });

    // The slot is no longer offered to the public.
    const slotsAfter = await asPublic().booking.slots({ serviceId: "suivi" });
    expect(slotsAfter.find(d => d.date === date)?.times).not.toContain("10:00");

    // Admin cannot double-book either.
    await expect(a.admin.bookings.create({ serviceId: "suivi", date, time: "10:00", ...person({ fullName: "Autre" }) })).rejects.toThrow(/occupé/);

    const edited = await a.admin.bookings.update({ id, data: { fullName: "Sara A.", adminNote: "rappeler" } });
    expect(edited).toMatchObject({ fullName: "Sara A.", adminNote: "rappeler", source: "admin" });

    const moved = await a.admin.bookings.reschedule({ id, date, time: "11:00", serviceId: "bilan" });
    expect(moved).toMatchObject({ time: "11:00", serviceId: "bilan", durationMin: 60 });
    const after = await asPublic().booking.slots({ serviceId: "suivi" });
    const times = after.find(d => d.date === date)!.times;
    expect(times).toContain("10:00");          // old slot freed
    expect(times).not.toContain("11:30");      // bilan now covers 11:00–12:00

    expect((await a.admin.bookings.setStatus({ id, status: "done" })).status).toBe("done");

    // Cancel frees the slot; restoring takes it back, and fails if someone else took it meanwhile.
    await a.admin.bookings.setStatus({ id, status: "cancelled" });
    const other = await a.admin.bookings.create({ serviceId: "suivi", date, time: "11:30", ...person({ fullName: "Autre" }) });
    await expect(a.admin.bookings.setStatus({ id, status: "confirmed" })).rejects.toThrow(/occupé/);
    await a.admin.bookings.delete({ id: other.id });
    expect((await a.admin.bookings.setStatus({ id, status: "confirmed" })).status).toBe("confirmed");

    const listed = await a.admin.bookings.list({ from: date, to: date, search: "Sara" });
    expect(listed.map(b => b.id)).toContain(id);
    await a.admin.bookings.delete({ id });
    expect((await a.admin.bookings.list({ from: date, to: date })).length).toBe(0);
  });

  it("keeps a failed reschedule atomic: the booking stays where it was", async () => {
    const a = asAdmin();
    const date = weekday(6);
    const x = await a.admin.bookings.create({ serviceId: "suivi", date, time: "09:00", ...person() });
    await a.admin.bookings.create({ serviceId: "suivi", date, time: "10:00", ...person({ fullName: "Blocker" }) });
    await expect(a.admin.bookings.reschedule({ id: x.id, date, time: "10:00" })).rejects.toThrow(/occupé/);
    const [row] = (await a.admin.bookings.list({ from: date, to: date })).filter(b => b.id === x.id);
    expect(row.time).toBe("09:00");
    // and its own cell is still protected
    await expect(a.admin.bookings.create({ serviceId: "suivi", date, time: "09:00", ...person({ fullName: "Zed" }) })).rejects.toThrow(/occupé/);
  });

  it("patient file: details, session journal, linked bookings, delete detaches bookings", async () => {
    const a = asAdmin();
    const p = await a.admin.patients.create({ firstName: "Adam", lastName: "Idrissi", phone: "0677000000", school: "École Ibn Batouta", diagnosis: "Bégaiement" } as never);
    expect(p).toMatchObject({ school: "École Ibn Batouta", diagnosis: "Bégaiement" });

    await a.admin.patients.addNote({ patientId: p.id, date: weekday(), content: "Respiration, premiers exercices." });
    const date = weekday(7);
    const b = await a.admin.bookings.create({ serviceId: "suivi", date, time: "15:00", fullName: "Mme Idrissi", phone: "0699000000", patientId: p.id });
    const phoneMatch = await a.admin.bookings.create({ serviceId: "suivi", date, time: "15:30", fullName: "Mme Idrissi", phone: "0677000000" });

    const file = await a.admin.patients.get({ id: p.id });
    expect(file.notes).toHaveLength(1);
    expect(file.bookings.map(x => x.id).sort()).toEqual([b.id, phoneMatch.id].sort());

    await a.admin.patients.deleteNote({ id: file.notes[0].id });
    expect((await a.admin.patients.get({ id: p.id })).notes).toHaveLength(0);

    await a.admin.patients.delete({ id: p.id });
    await expect(a.admin.patients.get({ id: p.id })).rejects.toThrow();
    const kept = (await a.admin.bookings.list({ from: date, to: date })).find(x => x.id === b.id)!;
    expect(kept.patientId).toBeNull();
  });

  it("settings: hours, services, rules and closures change what the public can book", async () => {
    const a = asAdmin();
    const date = weekday(8);
    const { settings } = await a.admin.settings.get();
    const hours = { ...settings.hours } as Record<string, Array<[string, string]>>;
    hours[String(weekdayOf(date))] = [["14:00", "15:00"]];
    const saved = await a.admin.settings.save({
      ...settings, hours,
      services: [...settings.services, { id: "visio", label: "Séance en visio", detail: "", durationMin: 30, active: true }],
    } as never);
    expect(saved.services.map(s => s.id)).toContain("visio");

    const slots = await asPublic().booking.slots({ serviceId: "visio" });
    expect(slots.find(d => d.date === date)!.times).toEqual(["14:00", "14:30"]);
    expect((await asPublic().booking.config()).services.map(s => s.id)).toContain("visio");

    // A closure on that day removes everything; a partial closure only its hours.
    const c = await a.admin.settings.addClosure({ startDate: date, endDate: date, startTime: "14:00", endTime: "14:30", reason: "formation" });
    expect((await asPublic().booking.slots({ serviceId: "visio" })).find(d => d.date === date)!.times).toEqual(["14:30"]);
    await a.admin.settings.removeClosure({ id: c.id });
    await a.admin.settings.addClosure({ startDate: date, endDate: date, startTime: null, endTime: null, reason: null });
    expect((await asPublic().booking.slots({ serviceId: "visio" })).find(d => d.date === date)!.times).toEqual([]);

    // A deactivated service can no longer be booked online.
    await a.admin.settings.save({ ...saved, services: saved.services.map(s => (s.id === "visio" ? { ...s, active: false } : s)) } as never);
    expect((await asPublic().booking.config()).services.map(s => s.id)).not.toContain("visio");
    expect((await asPublic().booking.slots({ serviceId: "visio" })).every(d => d.times.length === 0)).toBe(true);
  });

  it("settings validation rejects nonsense with readable messages", async () => {
    const a = asAdmin();
    const { settings } = await a.admin.settings.get();
    const bad = (patch: object) => a.admin.settings.save({ ...settings, ...patch } as never);
    await expect(bad({ hours: { ...settings.hours, 1: [["15:00", "09:00"]] } })).rejects.toThrow(/invalide/);
    await expect(bad({ hours: { ...settings.hours, 1: [["09:00", "13:00"], ["12:00", "15:00"]] } })).rejects.toThrow(/chevauch/);
    await expect(bad({ services: [] })).rejects.toThrow(/au moins un service/);
    await expect(bad({ services: settings.services.map(s => ({ ...s, durationMin: 45 })) })).rejects.toThrow(/30 minutes/);
    await expect(bad({ contact: { ...settings.contact, mapsUrl: "javascript:alert(1)" } })).rejects.toThrow(/http/);
    await expect(a.admin.settings.addClosure({ startDate: "2030-02-02", endDate: "2030-02-01", startTime: null, endTime: null, reason: null })).rejects.toThrow(/précède/);
  });
});
