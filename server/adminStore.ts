import { and, asc, desc, eq, gte, inArray, like, lte, or } from "drizzle-orm";
import { bookingCells, bookings, patients, sessionNotes, type Booking } from "../drizzle/schema";
import { cellsFor } from "../shared/booking";
import { SlotTakenError } from "./bookingStore";
import { getDb } from "./db";

type Status = "confirmed" | "cancelled" | "done" | "no_show";

const db = async () => {
  const d = await getDb();
  if (!d) throw new Error("Database is not available.");
  return d;
};

function isDuplicateKey(error: unknown): boolean {
  let e: any = error;
  for (let i = 0; e && i < 4; i++, e = e.cause) {
    if (e.code === "ER_DUP_ENTRY" || e.errno === 1062) return true;
  }
  return false;
}

/** Escape LIKE wildcards so a search for "%" or "_" matches literally. */
const likeTerm = (q: string) => `%${q.replace(/[\\%_]/g, m => "\\" + m)}%`;

export class NotFoundError extends Error {}

export type AdminBookingInput = {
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
  adminNote: string | null;
  patientId: number | null;
};

export const adminStore = {
  // ── bookings ──────────────────────────────────────────────────────────────
  async listBookings(f: { from: string; to: string; statuses?: Status[]; search?: string }): Promise<Booking[]> {
    const d = await db();
    const conds = [gte(bookings.date, f.from), lte(bookings.date, f.to)];
    if (f.statuses?.length) conds.push(inArray(bookings.status, f.statuses));
    if (f.search?.trim()) {
      const t = likeTerm(f.search.trim());
      conds.push(or(like(bookings.fullName, t), like(bookings.phone, t), like(bookings.patientName, t), like(bookings.ref, t))!);
    }
    return d.select().from(bookings).where(and(...conds)).orderBy(asc(bookings.date), asc(bookings.time)).limit(2000);
  },

  async getBooking(id: number): Promise<Booking | null> {
    const d = await db();
    const [row] = await d.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    return row ?? null;
  },

  /** Create a booking made by the cabinet. Conflicts are checked by the cell primary key. */
  async createBooking(b: AdminBookingInput): Promise<number> {
    const d = await db();
    try {
      return await d.transaction(async tx => {
        const [res] = await tx.insert(bookings).values({ ...b, status: "confirmed", source: "admin" });
        const id = (res as unknown as { insertId: number }).insertId;
        await tx.insert(bookingCells).values(cellsFor(b.time, b.durationMin).map(time => ({ date: b.date, time, bookingId: id })));
        return id;
      });
    } catch (e) {
      if (isDuplicateKey(e)) throw new SlotTakenError();
      throw e;
    }
  },

  async updateBooking(id: number, fields: Partial<Pick<Booking, "fullName" | "phone" | "email" | "patientName" | "note" | "adminNote" | "patientId">>): Promise<Booking> {
    const d = await db();
    if (Object.keys(fields).length) await d.update(bookings).set(fields).where(eq(bookings.id, id));
    const row = await this.getBooking(id);
    if (!row) throw new NotFoundError();
    return row;
  },

  /** Move a booking (and optionally change its service/duration). All-or-nothing. */
  async rescheduleBooking(id: number, to: { date: string; time: string; serviceId: string; durationMin: number }): Promise<Booking> {
    const d = await db();
    try {
      await d.transaction(async tx => {
        const [row] = await tx.select().from(bookings).where(eq(bookings.id, id)).limit(1);
        if (!row) throw new NotFoundError();
        if (row.status === "cancelled") throw new Error("CANCELLED");
        await tx.delete(bookingCells).where(eq(bookingCells.bookingId, id));
        await tx.insert(bookingCells).values(cellsFor(to.time, to.durationMin).map(time => ({ date: to.date, time, bookingId: id })));
        await tx.update(bookings).set(to).where(eq(bookings.id, id));
      });
    } catch (e) {
      if (isDuplicateKey(e)) throw new SlotTakenError();
      throw e;
    }
    return (await this.getBooking(id))!;
  },

  /** Cancelling frees the slot; re-confirming takes it again (and fails if someone else got it). */
  async setStatus(id: number, status: Status): Promise<Booking> {
    const d = await db();
    try {
      await d.transaction(async tx => {
        const [row] = await tx.select().from(bookings).where(eq(bookings.id, id)).limit(1);
        if (!row) throw new NotFoundError();
        if (status === "cancelled" && row.status !== "cancelled") {
          await tx.delete(bookingCells).where(eq(bookingCells.bookingId, id));
        } else if (status !== "cancelled" && row.status === "cancelled") {
          await tx.insert(bookingCells).values(cellsFor(row.time, row.durationMin).map(time => ({ date: row.date, time, bookingId: id })));
        }
        await tx.update(bookings).set({ status }).where(eq(bookings.id, id));
      });
    } catch (e) {
      if (isDuplicateKey(e)) throw new SlotTakenError();
      throw e;
    }
    return (await this.getBooking(id))!;
  },

  async deleteBooking(id: number): Promise<void> {
    const d = await db();
    await d.transaction(async tx => {
      await tx.delete(bookingCells).where(eq(bookingCells.bookingId, id));
      await tx.delete(bookings).where(eq(bookings.id, id));
    });
  },

  // ── patient file ──────────────────────────────────────────────────────────
  /** Bookings of a patient: explicitly linked ones, plus bookings made with the patient's own phone. */
  async bookingsForPatient(patientId: number, phone: string | null): Promise<Booking[]> {
    const d = await db();
    const cond = phone ? or(eq(bookings.patientId, patientId), eq(bookings.phone, phone))! : eq(bookings.patientId, patientId);
    return d.select().from(bookings).where(cond).orderBy(desc(bookings.date), desc(bookings.time)).limit(300);
  },

  async notesFor(patientId: number) {
    const d = await db();
    return d.select().from(sessionNotes).where(eq(sessionNotes.patientId, patientId)).orderBy(desc(sessionNotes.date), desc(sessionNotes.id));
  },

  async addNote(patientId: number, date: string, content: string) {
    const d = await db();
    const [p] = await d.select({ id: patients.id }).from(patients).where(eq(patients.id, patientId)).limit(1);
    if (!p) throw new NotFoundError();
    await d.insert(sessionNotes).values({ patientId, date, content });
    await d.update(patients).set({ updatedAt: new Date() }).where(eq(patients.id, patientId));
  },

  async deleteNote(id: number) {
    const d = await db();
    await d.delete(sessionNotes).where(eq(sessionNotes.id, id));
  },

  /** Permanently delete a patient file, its notes, and unlink (not delete) their bookings. */
  async deletePatient(id: number) {
    const d = await db();
    await d.transaction(async tx => {
      await tx.update(bookings).set({ patientId: null }).where(eq(bookings.patientId, id));
      await tx.delete(sessionNotes).where(eq(sessionNotes.patientId, id));
      await tx.delete(patients).where(eq(patients.id, id));
    });
  },
};
