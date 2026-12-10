import { beforeEach, describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { SlotTakenError, setBookingStoreForTests, type BookingStore, type NewBooking } from "./bookingStore";
import { CABINET, addDays, cellKey, cellsFor, nowInCabinet, slotsForDay, weekdayOf } from "../shared/booking";
import type { TrpcContext } from "./_core/context";


/** Test-only store. The app itself has no in-memory fallback: production always uses the database. */
function createMemoryStore(): BookingStore {
  const rows = new Map<string, NewBooking & { status: "confirmed" | "cancelled" }>();
  const cells = new Map<string, string>();
  return {
    async takenCells(dates) {
      return new Set([...cells.keys()].filter(k => dates.includes(k.slice(0, 10))));
    },
    async create(b) {
      const keys = cellsFor(b.time, b.durationMin).map(t => cellKey(b.date, t));
      if (keys.some(k => cells.has(k))) throw new SlotTakenError();
      keys.forEach(k => cells.set(k, b.ref));
      rows.set(b.ref, { ...b, status: "confirmed" });
    },
    async find(ref) {
      const r = rows.get(ref);
      return r ? { ref: r.ref, phone: r.phone, status: r.status, date: r.date, time: r.time } : null;
    },
    async cancel(ref) {
      const r = rows.get(ref);
      if (!r) return;
      r.status = "cancelled";
      for (const [k, v] of cells) if (v === ref) cells.delete(k);
    },
    async countUpcomingByPhone(phone, fromDate) {
      return [...rows.values()].filter(r => r.phone === phone && r.status === "confirmed" && r.date >= fromDate).length;
    },
  };
}

// Each test gets its own IP so the in-memory per-IP throttle doesn't leak between tests.
let testIp = 0;
const caller = () =>
  appRouter.createCaller({ user: null, req: { headers: {}, ip: `10.0.0.${testIp}` }, res: {} } as unknown as TrpcContext);

/** First open weekday (Mon–Fri) at least 3 days out, so lead time never interferes. */
function futureWeekday(offset = 3) {
  let d = addDays(nowInCabinet().date, offset);
  while (weekdayOf(d) === 0 || weekdayOf(d) === 6) d = addDays(d, 1);
  return d;
}
const valid = (over = {}) => ({
  serviceId: "suivi" as const, date: futureWeekday(), time: "10:00",
  fullName: "Sara Alaoui", phone: "06 12 34 56 78", ...over,
});

beforeEach(() => {
  testIp++;
  setBookingStoreForTests(createMemoryStore());
});

describe("slotsForDay", () => {
  it("is empty on Sunday and outside the booking window", () => {
    let sunday = addDays(nowInCabinet().date, 1);
    while (weekdayOf(sunday) !== 0) sunday = addDays(sunday, 1);
    expect(slotsForDay(sunday, "suivi", new Set())).toEqual([]);
    expect(slotsForDay(addDays(nowInCabinet().date, -1), "suivi", new Set())).toEqual([]);
    expect(slotsForDay(addDays(nowInCabinet().date, CABINET.horizonDays + 5), "suivi", new Set())).toEqual([]);
  });

  it("never lets a service run past the end of a morning/afternoon window", () => {
    const d = futureWeekday();
    expect(slotsForDay(d, "bilan", new Set())).not.toContain("12:30"); // 60 min would end 13:30
    expect(slotsForDay(d, "bilan", new Set())).toContain("12:00");
    expect(slotsForDay(d, "suivi", new Set())).toContain("12:30");
    expect(slotsForDay(d, "suivi", new Set())).not.toContain("13:00"); // lunch break
  });

  it("removes starts that overlap an already reserved cell", () => {
    const d = futureWeekday();
    const taken = new Set([cellKey(d, "10:30")]);
    const bilan = slotsForDay(d, "bilan", taken);
    expect(bilan).not.toContain("10:00"); // 10:00–11:00 overlaps 10:30
    expect(bilan).not.toContain("10:30");
    expect(bilan).toContain("11:00");
  });
});

describe("booking router", () => {
  it("books a slot, hides it afterwards, and rejects a second booking of the same time", async () => {
    const b = valid();
    const res = await caller().booking.create(b);
    expect(res.ref).toMatch(/^IR-[A-Z0-9]{6}$/);

    const days = await caller().booking.slots({ serviceId: "suivi" });
    expect(days.find(x => x.date === b.date)!.times).not.toContain("10:00");

    await expect(caller().booking.create(valid({ fullName: "Autre Personne", phone: "0698765432" })))
      .rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("blocks a longer booking that would overlap an existing one", async () => {
    await caller().booking.create(valid({ time: "10:30" }));
    await expect(caller().booking.create(valid({ serviceId: "bilan", time: "10:00", phone: "0611111111" })))
      .rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("rejects bad phone numbers and past or closed times", async () => {
    await expect(caller().booking.create(valid({ phone: "abc" }))).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller().booking.create(valid({ time: "13:00" }))).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(caller().booking.create(valid({ date: addDays(nowInCabinet().date, -2) }))).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("caps upcoming bookings per phone number", async () => {
    await caller().booking.create(valid({ time: "09:00" }));
    await caller().booking.create(valid({ time: "09:30" }));
    await expect(caller().booking.create(valid({ time: "11:00" }))).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
  });

  it("swallows honeypot submissions without saving anything", async () => {
    await caller().booking.create(valid({ website: "http://spam" }));
    const days = await caller().booking.slots({ serviceId: "suivi" });
    expect(days.find(x => x.date === valid().date)!.times).toContain("10:00");
  });

  it("cancels only with the matching phone, then frees the slot", async () => {
    const b = valid();
    const { ref } = await caller().booking.create(b);
    await expect(caller().booking.cancel({ ref, phone: "0600000000" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await caller().booking.cancel({ ref, phone: "0612345678" });
    const days = await caller().booking.slots({ serviceId: "suivi" });
    expect(days.find(x => x.date === b.date)!.times).toContain("10:00");
    await expect(caller().booking.cancel({ ref, phone: "0612345678" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
