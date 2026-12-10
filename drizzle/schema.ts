import { int, mysqlEnum, mysqlTable, primaryKey, text, timestamp, varchar } from "drizzle-orm/mysql-core";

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
export const bookings = mysqlTable("bookings", {
  id: int("id").autoincrement().primaryKey(),
  ref: varchar("ref", { length: 16 }).notNull().unique(),
  serviceId: varchar("serviceId", { length: 16 }).notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  time: varchar("time", { length: 5 }).notNull(),
  durationMin: int("durationMin").notNull(),
  fullName: varchar("fullName", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  email: varchar("email", { length: 320 }),
  patientName: varchar("patientName", { length: 120 }),
  note: text("note"),
  status: mysqlEnum("status", ["confirmed", "cancelled"]).default("confirmed").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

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
  objective: varchar("objective", { length: 200 }),
  notes: text("notes"),
  status: mysqlEnum("patient_status", ["active", "pending", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Patient = typeof patients.$inferSelect;
