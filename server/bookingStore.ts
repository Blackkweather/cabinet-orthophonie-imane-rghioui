import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import { bookingCells, bookings, type Booking } from "../drizzle/schema";
import { cellKey, cellsFor } from "../shared/booking";
import { getDb } from "./db";

export type NewBooking = {
  ref: string;
  serviceId: string;
  date: string;
  time: string;
  durationMin: number;
  fullName: string;
  phone: string;
  email: string | null;
  patientName: string | null;
  note: string | null;
};

export class SlotTakenError extends Error {
  constructor() {
    super("SLOT_TAKEN");
  }
}

export interface BookingStore {
  /** Cell keys ("2026-06-18T10:30") reserved on any of the given dates. */
  takenCells(dates: string[]): Promise<Set<string>>;
  /** Atomically reserve every cell and save the booking. Throws SlotTakenError on a clash. */
  create(b: NewBooking): Promise<void>;
  find(ref: string): Promise<Pick<Booking, "ref" | "phone" | "status" | "date" | "time"> | null>;
  cancel(ref: string): Promise<void>;
  countUpcomingByPhone(phone: string, fromDate: string): Promise<number>;
  /** Admin: confirmed bookings between two dates (inclusive), oldest first. */
  listRange(from: string, to: string): Promise<Booking[]>;
}

function isDuplicateKey(error: unknown): boolean {
  let e: any = error;
  for (let i = 0; e && i < 4; i++, e = e.cause) {
    if (e.code === "ER_DUP_ENTRY" || e.errno === 1062) return true;
  }
  return false;
}

const mysqlStore: BookingStore = {
  async takenCells(dates) {
    const db = (await getDb())!;
    if (!dates.length) return new Set();
    const rows = await db.select().from(bookingCells).where(inArray(bookingCells.date, dates));
    return new Set(rows.map(r => cellKey(r.date, r.time)));
  },

  async create(b) {
    const db = (await getDb())!;
    try {
      await db.transaction(async tx => {
        const [res] = await tx.insert(bookings).values({ ...b, status: "confirmed" });
        const bookingId = (res as unknown as { insertId: number }).insertId;
        await tx.insert(bookingCells).values(
          cellsFor(b.time, b.durationMin).map(time => ({ date: b.date, time, bookingId })),
        );
      });
    } catch (error) {
      if (isDuplicateKey(error)) throw new SlotTakenError();
      throw error;
    }
  },

  async find(ref) {
    const db = (await getDb())!;
    const [row] = await db
      .select({ ref: bookings.ref, phone: bookings.phone, status: bookings.status, date: bookings.date, time: bookings.time, id: bookings.id })
      .from(bookings)
      .where(eq(bookings.ref, ref))
      .limit(1);
    return row ?? null;
  },

  async cancel(ref) {
    const db = (await getDb())!;
    await db.transaction(async tx => {
      const [row] = await tx.select({ id: bookings.id }).from(bookings).where(eq(bookings.ref, ref)).limit(1);
      if (!row) return;
      await tx.delete(bookingCells).where(eq(bookingCells.bookingId, row.id));
      await tx.update(bookings).set({ status: "cancelled" }).where(eq(bookings.id, row.id));
    });
  },

  async listRange(from, to) {
    const db = (await getDb())!;
    return db
      .select()
      .from(bookings)
      .where(and(eq(bookings.status, "confirmed"), gte(bookings.date, from), lte(bookings.date, to)))
      .orderBy(asc(bookings.date), asc(bookings.time));
  },

  async countUpcomingByPhone(phone, fromDate) {
    const db = (await getDb())!;
    const rows = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.phone, phone), eq(bookings.status, "confirmed"), gte(bookings.date, fromDate)));
    return rows.length;
  },
};

let override: BookingStore | null = null;

/** Tests inject a store here. */
export function setBookingStoreForTests(store: BookingStore | null) {
  override = store;
}

export async function getBookingStore(): Promise<BookingStore> {
  if (override) return override;
  if (await getDb()) return mysqlStore;
  // Never fall back to memory or browser storage: a booking that isn't in the database doesn't exist.
  throw new Error("Database is not available: bookings cannot be saved.");
}
