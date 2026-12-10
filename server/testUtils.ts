// Test helper: the tables the dashboard tests clean up.
import { appSettings, bookingCells, bookings, closures, patients, sessionNotes } from "../drizzle/schema";

export const appAdminTables = () => ({ appSettings, bookingCells, bookings, closures, patients, sessionNotes });
