import { and, desc, eq, like, ne, or } from "drizzle-orm";
import { patients, type Patient } from "../drizzle/schema";
import { getDb } from "./db";

export type PatientInput = {
  firstName: string;
  lastName: string;
  birthYear: number | null;
  guardianName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  school: string | null;
  referredBy: string | null;
  diagnosis: string | null;
  objective: string | null;
  notes: string | null;
};

const db = async () => {
  const d = await getDb();
  if (!d) throw new Error("Database is not available.");
  return d;
};

/** Escape LIKE wildcards so a search for "%" or "_" matches literally. */
const likeTerm = (q: string) => `%${q.replace(/[\\%_]/g, m => "\\" + m)}%`;

export const patientStore = {
  async list(opts: { search?: string; status?: "active" | "pending" | "archived" | "all" } = {}): Promise<Patient[]> {
    const d = await db();
    const conditions = [];
    // Archived patients stay hidden unless explicitly requested.
    if (opts.status && opts.status !== "all") conditions.push(eq(patients.status, opts.status));
    else conditions.push(ne(patients.status, "archived"));
    if (opts.search?.trim()) {
      const t = likeTerm(opts.search.trim());
      conditions.push(or(like(patients.firstName, t), like(patients.lastName, t), like(patients.guardianName, t), like(patients.objective, t), like(patients.phone, t), like(patients.diagnosis, t))!);
    }
    return d.select().from(patients).where(and(...conditions)).orderBy(desc(patients.updatedAt)).limit(500);
  },

  async create(input: PatientInput): Promise<Patient> {
    const d = await db();
    const [res] = await d.insert(patients).values({ ...input, status: "active" });
    const [row] = await d.select().from(patients).where(eq(patients.id, (res as unknown as { insertId: number }).insertId)).limit(1);
    return row;
  },

  async update(id: number, input: Partial<PatientInput> & { status?: "active" | "pending" | "archived" }): Promise<Patient | null> {
    const d = await db();
    if (Object.keys(input).length) await d.update(patients).set(input).where(eq(patients.id, id));
    const [row] = await d.select().from(patients).where(eq(patients.id, id)).limit(1);
    return row ?? null;
  },

  async get(id: number): Promise<Patient | null> {
    const d = await db();
    const [row] = await d.select().from(patients).where(eq(patients.id, id)).limit(1);
    return row ?? null;
  },

  async counts(): Promise<{ active: number; pending: number }> {
    const d = await db();
    const rows = await d.select({ status: patients.status }).from(patients).where(ne(patients.status, "archived"));
    return { active: rows.filter(r => r.status === "active").length, pending: rows.filter(r => r.status === "pending").length };
  },
};
