import { customType, index, integer, pgEnum, pgTable, primaryKey, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
  fromDriver: v => Buffer.from(v),
});

export const roleEnum = pgEnum("role", ["user", "admin"]);
export const bookingStatusEnum = pgEnum("booking_status", ["confirmed", "cancelled", "done", "no_show"]);
export const bookingSourceEnum = pgEnum("booking_source", ["online", "admin"]);
export const patientStatusEnum = pgEnum("patient_status", ["active", "pending", "archived"]);

/**
 * Legacy user table. The professional area uses a single owner account configured by environment
 * variables (see README), so nothing reads or writes this table.
 */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: roleEnum("role").default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Patient bookings. date/time are wall-clock strings in the cabinet timezone. */
export const bookings = pgTable(
  "bookings",
  {
    id: serial("id").primaryKey(),
    ref: varchar("ref", { length: 16 }).notNull().unique(),
    serviceId: varchar("serviceId", { length: 32 }).notNull(),
    date: varchar("date", { length: 10 }).notNull(),
    time: varchar("time", { length: 5 }).notNull(),
    durationMin: integer("durationMin").notNull(),
    fullName: varchar("fullName", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    email: varchar("email", { length: 320 }),
    patientName: varchar("patientName", { length: 120 }),
    /** Message left by the person who booked. */
    note: text("note"),
    /** Private note, written by the cabinet. */
    adminNote: text("adminNote"),
    /** Link to a patient file, when the cabinet has made one. */
    patientId: integer("patientId"),
    status: bookingStatusEnum("status").default("confirmed").notNull(),
    source: bookingSourceEnum("source").default("online").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  t => [index("bookings_date_idx").on(t.date)],
);

/**
 * One row per reserved 30-minute cell. The composite primary key makes a
 * double-booking impossible at the database level, even under concurrent requests.
 */
export const bookingCells = pgTable(
  "booking_cells",
  {
    date: varchar("date", { length: 10 }).notNull(),
    time: varchar("time", { length: 5 }).notNull(),
    bookingId: integer("bookingId").notNull(),
  },
  t => [primaryKey({ columns: [t.date, t.time] })],
);

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = typeof bookings.$inferInsert;

/** Practice patients (admin only). Health-adjacent personal data: never exposed by a public procedure. */
export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  firstName: varchar("firstName", { length: 80 }).notNull(),
  lastName: varchar("lastName", { length: 80 }).notNull(),
  birthYear: integer("birthYear"),
  guardianName: varchar("guardianName", { length: 120 }),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 320 }),
  address: varchar("address", { length: 200 }),
  school: varchar("school", { length: 120 }),
  referredBy: varchar("referredBy", { length: 160 }),
  diagnosis: varchar("diagnosis", { length: 200 }),
  objective: varchar("objective", { length: 200 }),
  notes: text("notes"),
  status: patientStatusEnum("status").default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
});

export type Patient = typeof patients.$inferSelect;

/** Session journal for a patient file (admin only). */
export const sessionNotes = pgTable(
  "session_notes",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patientId").notNull(),
    /** Wall-clock date of the session, "YYYY-MM-DD". */
    date: varchar("date", { length: 10 }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  t => [index("session_notes_patient_idx").on(t.patientId)],
);
export type SessionNote = typeof sessionNotes.$inferSelect;

/** Days or hours when the cabinet cannot be booked (holidays, training, ...). */
export const closures = pgTable("closures", {
  id: serial("id").primaryKey(),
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
export const appSettings = pgTable("app_settings", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()).notNull(),
});

/** Photos uploaded from the dashboard. Small (resized in the browser), served at /media/<id>. */
export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  mime: varchar("mime", { length: 32 }).notNull(),
  data: bytea("data").notNull(),
  bytes: integer("bytes").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
