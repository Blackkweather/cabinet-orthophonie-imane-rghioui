import { index, int, mysqlEnum, mysqlTable, primaryKey, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Legacy user table. The professional area now uses a single owner account configured by environment
 * variables (see README), so nothing reads or writes this table.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** External identifier, unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Patient bookings. date/time are wall-clock strings in the cabinet timezone. */
export const bookings = mysqlTable(
  "bookings",
  {
    id: int("id").autoincrement().primaryKey(),
    ref: varchar("ref", { length: 16 }).notNull().unique(),
    serviceId: varchar("serviceId", { length: 32 }).notNull(),
    date: varchar("date", { length: 10 }).notNull(),
    time: varchar("time", { length: 5 }).notNull(),
    durationMin: int("durationMin").notNull(),
    fullName: varchar("fullName", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    email: varchar("email", { length: 320 }),
    patientName: varchar("patientName", { length: 120 }),
    /** Message left by the person who booked. */
    note: text("note"),
    /** Private note, written by the cabinet. */
    adminNote: text("adminNote"),
    /** Link to a patient file, when the cabinet has made one. */
    patientId: int("patientId"),
    status: mysqlEnum("status", ["confirmed", "cancelled", "done", "no_show"]).default("confirmed").notNull(),
    source: mysqlEnum("source", ["online", "admin"]).default("online").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  t => [index("bookings_date_idx").on(t.date)],
);

/**
 * One row per reserved 30-minute cell. The composite primary key makes a
 * double-booking impossible at the database level, even under concurrent requests.
 */
export const bookingCells = mysqlTable(
  "booking_cells",
  {
    date: varchar("date", { length: 10 }).notNull(),
    time: varchar("time", { length: 5 }).notNull(),
    bookingId: int("bookingId").notNull(),
  },
  t => [primaryKey({ columns: [t.date, t.time] })],
);

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = typeof bookings.$inferInsert;

/** Practice patients (admin only). Health-adjacent personal data: never exposed by a public procedure. */
export const patients = mysqlTable("patients", {
  id: int("id").autoincrement().primaryKey(),
  firstName: varchar("firstName", { length: 80 }).notNull(),
  lastName: varchar("lastName", { length: 80 }).notNull(),
  birthYear: int("birthYear"),
  guardianName: varchar("guardianName", { length: 120 }),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 320 }),
  address: varchar("address", { length: 200 }),
  school: varchar("school", { length: 120 }),
  referredBy: varchar("referredBy", { length: 160 }),
  diagnosis: varchar("diagnosis", { length: 200 }),
  objective: varchar("objective", { length: 200 }),
  notes: text("notes"),
  status: mysqlEnum("patient_status", ["active", "pending", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Patient = typeof patients.$inferSelect;

/** Session journal for a patient file (admin only). */
export const sessionNotes = mysqlTable(
  "session_notes",
  {
    id: int("id").autoincrement().primaryKey(),
    patientId: int("patientId").notNull(),
    /** Wall-clock date of the session, "YYYY-MM-DD". */
    date: varchar("date", { length: 10 }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  t => [index("session_notes_patient_idx").on(t.patientId)],
);
export type SessionNote = typeof sessionNotes.$inferSelect;

/** Days or hours when the cabinet cannot be booked (holidays, training, ...). */
export const closures = mysqlTable("closures", {
  id: int("id").autoincrement().primaryKey(),
  startDate: varchar("startDate", { length: 10 }).notNull(),
  endDate: varchar("endDate", { length: 10 }).notNull(),
  /** Both null = the whole day(s). */
  startTime: varchar("startTime", { length: 5 }),
  endTime: varchar("endTime", { length: 5 }),
  reason: varchar("reason", { length: 160 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type Closure = typeof closures.$inferSelect;

/** Editable cabinet configuration (hours, services, rules, contact) stored as JSON under one key. */
export const appSettings = mysqlTable("app_settings", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
