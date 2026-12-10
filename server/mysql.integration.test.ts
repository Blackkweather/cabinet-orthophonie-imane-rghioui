// Runs against a real MySQL. Skipped unless TEST_DATABASE_URL is set, e.g.
//   TEST_DATABASE_URL=mysql://root@127.0.0.1:3306/imane_test pnpm test   (after `pnpm db:migrate` on that database)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { bookingCells, bookings } from "../drizzle/schema";
import { addDays, cellsFor, nowInCabinet, weekdayOf } from "../shared/booking";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { SlotTakenError, getBookingStore, type NewBooking } from "./bookingStore";
import { appRouter } from "./routers";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

let seq = 0;
function weekday(offset = 4) {
  let d = addDays(nowInCabinet().date, offset);
  while (weekdayOf(d) === 0 || weekdayOf(d) === 6) d = addDays(d, 1);
  return d;
}
const booking = (over: Partial<NewBooking> = {}): NewBooking => ({
  ref: `IT-${Date.now().toString(36)}${seq++}`.toUpperCase().slice(0, 16),
  serviceId: "suivi", date: weekday(), time: "10:00", durationMin: 30,
  fullName: "Test Patient", phone: "0611111111", email: null, patientName: null, note: null, ...over,
});

const ctx = (user: TrpcContext["user"], ip: string) =>
  ({ user, req: { headers: {}, ip }, res: { cookie() {}, clearCookie() {} } }) as unknown as TrpcContext;
const admin = { id: 1, openId: "owner", name: "Imane", email: "o@x.y", role: "admin" as const };

describe.skipIf(!url)("MySQL integration", () => {
  beforeAll(async () => {
    const db = (await getDb())!;
    await db.delete(bookingCells);
    await db.delete(bookings);
  });
  afterAll(async () => {
    const db = (await getDb())!;
    await db.delete(bookingCells);
    await db.delete(bookings);
  });

  it("stores a booking with its cells and reads it back", async () => {
    const store = await getBookingStore();
    const b = booking({ serviceId: "bilan", durationMin: 60, time: "09:00" });
    await store.create(b);
    const taken = await store.takenCells([b.date]);
    expect([...taken].sort()).toEqual(cellsFor("09:00", 60).map(t => `${b.date}T${t}`).sort());
    expect(await store.find(b.ref)).toMatchObject({ ref: b.ref, status: "confirmed", phone: "0611111111" });
  });

  it("rejects an overlapping booking and leaves no orphan row behind (transaction rolls back)", async () => {
    const store = await getBookingStore();
    const first = booking({ time: "11:00" });
    await store.create(first);
    const clash = booking({ serviceId: "bilan", durationMin: 60, time: "10:30", date: first.date });
    await expect(store.create(clash)).rejects.toBeInstanceOf(SlotTakenError);
    expect(await store.find(clash.ref)).toBeNull();
    const db = (await getDb())!;
    expect((await db.select().from(bookingCells).where(eq(bookingCells.bookingId, 0))).length).toBe(0);
  });

  it("lets exactly one of 15 simultaneous requests win the same slot", async () => {
    const store = await getBookingStore();
    const date = weekday(6);
    const results = await Promise.allSettled(
      Array.from({ length: 15 }, (_, i) => store.create(booking({ date, time: "15:00", phone: `06000000${String(i).padStart(2, "0")}` }))),
    );
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    const rejected = results.filter(r => r.status === "rejected") as PromiseRejectedResult[];
    expect(rejected).toHaveLength(14);
    expect(rejected.every(r => r.reason instanceof SlotTakenError)).toBe(true);
    const db = (await getDb())!;
    expect((await db.select().from(bookings).where(eq(bookings.date, date))).filter(b => b.time === "15:00")).toHaveLength(1);
  });

  it("frees cells on cancel so the slot can be booked again", async () => {
    const store = await getBookingStore();
    const b = booking({ time: "16:00", date: weekday(7) });
    await store.create(b);
    await store.cancel(b.ref);
    expect(await store.find(b.ref)).toMatchObject({ status: "cancelled" });
    await expect(store.create(booking({ time: "16:00", date: b.date }))).resolves.toBeUndefined();
  });

  it("public router end to end on MySQL: book, see it gone from slots, cancel with phone", async () => {
    const caller = appRouter.createCaller(ctx(null, "203.0.113.9"));
    const date = weekday(8);
    const made = await caller.booking.create({ serviceId: "suivi", date, time: "17:00", fullName: "Sara Alaoui", phone: "06 12 34 56 78" });
    const day = (await caller.booking.slots({ serviceId: "suivi" })).find(d => d.date === date);
    expect(day?.times).not.toContain("17:00");
    await expect(caller.booking.cancel({ ref: made.ref, phone: "0600000000" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await caller.booking.cancel({ ref: made.ref, phone: "0612345678" });
    expect((await caller.booking.slots({ serviceId: "suivi" })).find(d => d.date === date)?.times).toContain("17:00");
  });

  it("admin sees bookings with contact details; the public cannot", async () => {
    const store = await getBookingStore();
    const b = booking({ time: "12:00", date: weekday(9), fullName: "Admin Visible", phone: "0699999999" });
    await store.create(b);
    const range = { from: b.date, to: b.date };
    const rows = await appRouter.createCaller(ctx(admin, "198.51.100.1")).admin.bookings.list(range);
    expect(rows.find(r => r.ref === b.ref)).toMatchObject({ fullName: "Admin Visible", phone: "0699999999", label: "Séance de suivi" });
    await expect(appRouter.createCaller(ctx(null, "198.51.100.2")).admin.bookings.list(range)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const adminCall = appRouter.createCaller(ctx(admin, "198.51.100.1"));
    await adminCall.admin.bookings.setStatus({ id: rows.find(r => r.ref === b.ref)!.id, status: "cancelled" });
    expect((await adminCall.admin.bookings.list({ ...range, statuses: ["confirmed"] })).some(r => r.ref === b.ref)).toBe(false);
  });

  it("patients: create, search (wildcards are literal), edit without wiping other fields, archive hides", async () => {
    const a = appRouter.createCaller(ctx(admin, "198.51.100.3"));
    const p = await a.admin.patients.create({ firstName: "Lina", lastName: "Alaoui", birthYear: 2017, objective: "Articulation", phone: "06 00 00 00 01" } as never);
    expect(p).toMatchObject({ firstName: "Lina", phone: "0600000001", status: "active" });
    expect((await a.admin.patients.list({ search: "alao" })).some(x => x.id === p.id)).toBe(true);
    expect(await a.admin.patients.list({ search: "%" })).toHaveLength(0); // a literal %, not "match everything"
    const edited = await a.admin.patients.update({ id: p.id, data: { objective: "Lecture" } });
    expect(edited).toMatchObject({ objective: "Lecture", firstName: "Lina", birthYear: 2017, phone: "0600000001" });
    await a.admin.patients.update({ id: p.id, data: { status: "archived" } });
    expect((await a.admin.patients.list()).some(x => x.id === p.id)).toBe(false);
    expect((await a.admin.patients.list({ status: "archived" })).some(x => x.id === p.id)).toBe(true);
    await expect(a.admin.patients.update({ id: 999999, data: { objective: "x" } })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(a.admin.patients.create({ firstName: "", lastName: "X" } as never)).rejects.toThrow();
  });

  it("every patient endpoint refuses anonymous callers", async () => {
    const anon = appRouter.createCaller(ctx(null, "198.51.100.4"));
    await expect(anon.admin.patients.list()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anon.admin.patients.create({ firstName: "A", lastName: "B" } as never)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anon.admin.bookings.delete({ id: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
