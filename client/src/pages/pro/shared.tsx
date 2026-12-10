import { useFocusTrap } from "@/hooks/useFocusTrap";
import { addDays, fromMinutes, weekdayOf } from "@shared/booking";
import type { inferRouterOutputs } from "@trpc/server";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { AppRouter } from "../../../../server/routers";

export type Out = inferRouterOutputs<AppRouter>;
export type Booking = Out["admin"]["bookings"]["list"][number];
export type PatientRow = Out["admin"]["patients"]["list"][number];
export type SettingsData = Out["admin"]["settings"]["get"];
export type Status = Booking["status"];

export const STATUS_LABEL: Record<Status, string> = {
  confirmed: "Confirmé", done: "Effectué", no_show: "Absent", cancelled: "Annulé",
};
export const PATIENT_STATUS_LABEL = { active: "Actif", pending: "En attente", archived: "Archivé" } as const;

/** 30-minute grid from 07:00 to 21:00 for time pickers. */
export const TIME_OPTIONS = Array.from({ length: 29 }, (_, i) => fromMinutes(7 * 60 + i * 30));

const TONES = ["coral", "blue", "sand"] as const;
export const toneFor = (serviceId: string, ids: string[]) => TONES[Math.max(0, ids.indexOf(serviceId)) % TONES.length];

export const monday = (date: string) => addDays(date, -((weekdayOf(date) + 6) % 7));
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map(n => n[0]).slice(0, 2).join("").toUpperCase();
export const age = (year: number | null) => (year ? `${new Date().getFullYear() - year} ans` : "—");
export const dayLabel = (date: string) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));
export const shortDate = (date: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));

export function Heading({ kicker, title, sub, action }: { kicker: string; title: React.ReactNode; sub: string; action?: React.ReactNode }) {
  return <div className="dashboard-heading"><div><span className="section-kicker">{kicker}</span><h1>{title}</h1><p>{sub}</p></div>{action}</div>;
}

/** Accessible dialog: focus trap, Escape and backdrop click close it. */
export function Modal({ label, onClose, wide, children }: { label: string; onClose: () => void; wide?: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div ref={box} className={`dashboard-modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        {children}
      </div>
    </div>
  );
}

export const ErrorLine = ({ error }: { error?: { message: string } | null }) =>
  error ? <p className="bk-error" role="alert">{error.message}</p> : null;

/** Compact CSV download (Excel-friendly: BOM + semicolon). */
export function downloadCsv(filename: string, rows: Array<Array<string | number | null | undefined>>) {
  // Prefix cells that start with a formula character so a spreadsheet never executes them.
  const cell = (v: string | number | null | undefined) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const blob = new Blob(["﻿" + rows.map(r => r.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
