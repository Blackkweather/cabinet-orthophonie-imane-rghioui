import { trpc } from "@/lib/trpc";
import { addDays, formatLongDate, nowInCabinet } from "@shared/booking";
import { Ban, Check, CheckCheck, Download, Phone, Plus, RotateCcw, Search, Trash2, UserX } from "lucide-react";
import { useState } from "react";
import {
  ErrorLine, Heading, Modal, STATUS_LABEL, TIME_OPTIONS, dayLabel, downloadCsv, initials, toneFor,
  type Booking, type PatientRow, type Status,
} from "./shared";

type Seed = { date?: string; time?: string; patient?: Pick<PatientRow, "id" | "firstName" | "lastName" | "phone" | "email" | "guardianName"> };

/** Create a booking (booking === null) or edit/move/close an existing one. */
export function BookingEditor({ booking, seed, onClose }: { booking: Booking | null; seed?: Seed; onClose: () => void }) {
  const utils = trpc.useUtils();
  const settings = trpc.admin.settings.get.useQuery();
  const patients = trpc.admin.patients.list.useQuery({ status: "all" });
  const services = settings.data?.settings.services ?? [];
  const refresh = () => { utils.admin.bookings.invalidate(); utils.admin.patients.get.invalidate(); };
  const done = () => { refresh(); onClose(); };

  const create = trpc.admin.bookings.create.useMutation({ onSuccess: done });
  const [cur, setCur] = useState(booking);
  const fresh = (r: Partial<Booking>) => { setCur(c => (c ? { ...c, ...r } : c)); refresh(); };
  const update = trpc.admin.bookings.update.useMutation({ onSuccess: fresh });
  const move = trpc.admin.bookings.reschedule.useMutation({ onSuccess: fresh });
  const setStatus = trpc.admin.bookings.setStatus.useMutation({ onSuccess: fresh });
  const remove = trpc.admin.bookings.delete.useMutation({ onSuccess: done });

  const p = seed?.patient;
  const [f, setF] = useState({
    serviceId: booking?.serviceId ?? "",
    date: booking?.date ?? seed?.date ?? nowInCabinet().date,
    time: booking?.time ?? seed?.time ?? "09:00",
    fullName: booking?.fullName ?? (p ? (p.guardianName || `${p.firstName} ${p.lastName}`) : ""),
    phone: booking?.phone ?? p?.phone ?? "",
    email: booking?.email ?? p?.email ?? "",
    patientName: booking?.patientName ?? (p ? `${p.firstName} ${p.lastName}` : ""),
    note: booking?.note ?? "",
    adminNote: booking?.adminNote ?? "",
    patientId: booking?.patientId ?? p?.id ?? null as number | null,
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const serviceId = f.serviceId || services[0]?.id || "";
  const [flash, setFlash] = useState("");
  const live = cur;
  const status: Status | null = live?.status ?? null;
  const err = create.error ?? update.error ?? move.error ?? setStatus.error ?? remove.error;

  const details = {
    fullName: f.fullName, phone: f.phone, email: f.email, patientName: f.patientName,
    note: f.note, adminNote: f.adminNote, patientId: f.patientId,
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setFlash("");
    if (!booking) create.mutate({ serviceId, date: f.date, time: f.time, ...details });
    else update.mutate({ id: booking.id, data: details }, { onSuccess: () => setFlash("Modifications enregistrées.") });
  };

  const patientOptions = patients.data ?? [];
  const patientSelect = (
    <label className="span2">Dossier patient lié
      <select value={f.patientId ?? ""} onChange={e => {
        const id = e.target.value ? Number(e.target.value) : null;
        const pt = patientOptions.find(x => x.id === id);
        setF({ ...f, patientId: id, ...(pt && !f.patientName ? { patientName: `${pt.firstName} ${pt.lastName}` } : {}) });
      }}>
        <option value="">Aucun</option>
        {patientOptions.map(x => <option key={x.id} value={x.id}>{x.lastName} {x.firstName}</option>)}
      </select>
    </label>
  );

  return (
    <Modal label={booking ? "Rendez-vous" : "Nouveau rendez-vous"} onClose={onClose} wide>
      <div className="eyebrow"><span className="eyebrow-dot"></span> {booking ? booking.label : "Nouveau rendez-vous"}</div>
      <h3>{booking ? <>{formatLongDate(live!.date)} · {live!.time} {status && <span className={`bstatus bstatus-${status}`}>{STATUS_LABEL[status]}</span>}</> : "Ajouter un rendez-vous"}</h3>
      {booking && <p className="muted-small">Réf. {booking.ref} · {live!.durationMin} min · {booking.source === "admin" ? "créé par le cabinet" : "réservé en ligne"}</p>}

      {booking && (
        <div className="quick-actions" role="group" aria-label="Changer le statut">
          {status !== "done" && status !== "cancelled" && <button type="button" className="chip-button" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: booking.id, status: "done" })}><CheckCheck size={14} /> Séance effectuée</button>}
          {status !== "no_show" && status !== "cancelled" && <button type="button" className="chip-button" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: booking.id, status: "no_show" })}><UserX size={14} /> Absent</button>}
          {status !== "confirmed" && status !== "cancelled" && <button type="button" className="chip-button" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: booking.id, status: "confirmed" })}><RotateCcw size={14} /> Remettre à confirmer</button>}
          {status === "cancelled"
            ? <button type="button" className="chip-button" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: booking.id, status: "confirmed" })}><RotateCcw size={14} /> Rétablir</button>
            : <button type="button" className="chip-button warn" disabled={setStatus.isPending} onClick={() => window.confirm("Annuler ce rendez-vous ? Le créneau sera libéré.") && setStatus.mutate({ id: booking.id, status: "cancelled" })}><Ban size={14} /> Annuler</button>}
        </div>
      )}

      {booking && status !== "cancelled" && (
        <fieldset className="move-box">
          <legend>Déplacer</legend>
          <MoveForm booking={live!} services={services} busy={move.isPending} onMove={(date, time, sid) => { setFlash(""); move.mutate({ id: booking.id, date, time, serviceId: sid }, { onSuccess: () => setFlash("Rendez-vous déplacé.") }); }} />
        </fieldset>
      )}

      <form onSubmit={save}>
        <div className="form-grid">
          {!booking && <>
            <label className="span2">Type de rendez-vous
              <select value={serviceId} onChange={set("serviceId")}>
                {services.map(s => <option key={s.id} value={s.id}>{s.label} · {s.durationMin} min{s.active ? "" : " (désactivé)"}</option>)}
              </select>
            </label>
            <label>Date<input type="date" required value={f.date} onChange={set("date")} /></label>
            <label>Heure<select value={f.time} onChange={set("time")}>{TIME_OPTIONS.map(t => <option key={t}>{t}</option>)}</select></label>
          </>}
          <label>Contact (nom)<input required value={f.fullName} onChange={set("fullName")} /></label>
          <label>Téléphone<input required type="tel" value={f.phone} onChange={set("phone")} /></label>
          <label>Email<input type="email" value={f.email} onChange={set("email")} /></label>
          <label>Patient (si différent)<input value={f.patientName} onChange={set("patientName")} /></label>
          {patientSelect}
          <label className="span2">Message du patient<textarea rows={2} maxLength={1000} value={f.note} onChange={set("note")} /></label>
          <label className="span2">Note privée (visible uniquement ici)<textarea rows={2} maxLength={2000} value={f.adminNote} onChange={set("adminNote")} /></label>
        </div>
        <ErrorLine error={err} />
        {flash && <p className="bk-ok" role="status">{flash}</p>}
        <div className="modal-actions">
          <button className="button button-dark" type="submit" disabled={create.isPending || update.isPending}>{booking ? "Enregistrer" : "Créer le rendez-vous"} <Check size={16} /></button>
          {booking && <a className="button button-outline" href={`tel:${booking.phone}`}><Phone size={15} /> Appeler</a>}
          {booking && <button type="button" className="button danger" disabled={remove.isPending} onClick={() => window.confirm("Supprimer définitivement ce rendez-vous ? Cette action est irréversible. Pour garder une trace, préférez « Annuler ».") && remove.mutate({ id: booking.id })}><Trash2 size={15} /> Supprimer</button>}
        </div>
      </form>
    </Modal>
  );
}

function MoveForm({ booking, services, busy, onMove }: { booking: Booking; services: Array<{ id: string; label: string; durationMin: number }>; busy: boolean; onMove: (date: string, time: string, serviceId?: string) => void }) {
  const [date, setDate] = useState(booking.date);
  const [time, setTime] = useState(booking.time);
  const [sid, setSid] = useState(booking.serviceId);
  const unchanged = date === booking.date && time === booking.time && sid === booking.serviceId;
  return (
    <div className="move-row">
      <input type="date" aria-label="Nouvelle date" value={date} onChange={e => setDate(e.target.value)} />
      <select aria-label="Nouvelle heure" value={time} onChange={e => setTime(e.target.value)}>{TIME_OPTIONS.map(t => <option key={t}>{t}</option>)}</select>
      <select aria-label="Type" value={sid} onChange={e => setSid(e.target.value)}>{services.map(s => <option key={s.id} value={s.id}>{s.label} ({s.durationMin} min)</option>)}{!services.some(s => s.id === booking.serviceId) && <option value={booking.serviceId}>{booking.label}</option>}</select>
      <button type="button" className="button button-coral" disabled={busy || unchanged || !date} onClick={() => onMove(date, time, sid !== booking.serviceId ? sid : undefined)}>Déplacer</button>
    </div>
  );
}

const RANGES = [
  { id: "upcoming", label: "À venir (60 j)" },
  { id: "week", label: "7 prochains jours" },
  { id: "past", label: "Passés (90 j)" },
  { id: "all", label: "Tout (±1 an)" },
] as const;

/** Searchable list of every booking, with status filters and CSV export. */
export function BookingsTab({ onOpen, onNew }: { onOpen: (b: Booking) => void; onNew: () => void }) {
  const today = nowInCabinet().date;
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("upcoming");
  const [statuses, setStatuses] = useState<Status[]>(["confirmed"]);
  const [search, setSearch] = useState("");
  const win = {
    upcoming: [today, addDays(today, 60)], week: [today, addDays(today, 6)],
    past: [addDays(today, -90), addDays(today, -1)], all: [addDays(today, -200), addDays(today, 190)],
  }[range];
  const q = trpc.admin.bookings.list.useQuery({ from: win[0], to: win[1], statuses, search: search || undefined });
  const rows = q.data ?? [];
  const toggle = (s: Status) => setStatuses(cur => (cur.includes(s) ? cur.filter(x => x !== s) : [...cur, s]));
  const services = trpc.admin.settings.get.useQuery().data?.settings.services.map(s => s.id) ?? [];
  const ordered = range === "past" ? [...rows].reverse() : rows;

  return <>
    <Heading kicker="Organisation" title="Rendez-vous" sub="Tous les rendez-vous : ouvrez-en un pour le déplacer, le modifier ou le clôturer." action={<button className="button button-coral" onClick={onNew}><Plus size={17} /> Nouveau rendez-vous</button>} />
    <div className="filter-row">
      <div className="search-box"><Search size={17} /><input aria-label="Rechercher un rendez-vous" placeholder="Nom, téléphone, référence…" value={search} onChange={e => setSearch(e.target.value)} /></div>
      <select className="filter-button" aria-label="Période" value={range} onChange={e => setRange(e.target.value as typeof range)}>{RANGES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
      <button className="filter-button" onClick={() => downloadCsv(`rendez-vous-${today}.csv`, [["Date", "Heure", "Durée (min)", "Type", "Statut", "Contact", "Patient", "Téléphone", "Email", "Message", "Note privée", "Réf."], ...ordered.map(b => [b.date, b.time, b.durationMin, b.label, STATUS_LABEL[b.status], b.fullName, b.patientName, b.phone, b.email, b.note, b.adminNote, b.ref])])} disabled={!rows.length}><Download size={15} /> Exporter</button>
    </div>
    <div className="chip-row" role="group" aria-label="Filtrer par statut">
      {(Object.keys(STATUS_LABEL) as Status[]).map(s => <button key={s} className={`chip-button ${statuses.includes(s) ? "on" : ""}`} aria-pressed={statuses.includes(s)} onClick={() => toggle(s)}>{STATUS_LABEL[s]}</button>)}
    </div>
    <div className="panel">
      {q.isLoading && <p className="empty-note">Chargement…</p>}
      <ErrorLine error={q.error} />
      {!q.isLoading && !rows.length && <p className="empty-note">Aucun rendez-vous pour ces filtres.</p>}
      <div className="appointment-list">
        {ordered.map(b => (
          <button className="appointment-row" key={b.id} onClick={() => onOpen(b)}>
            <span className={`time-pill ${toneFor(b.serviceId, services)}`}>{b.time}</span>
            <span className="patient-avatar">{initials(b.patientName || b.fullName)}</span>
            <span className="appointment-name"><strong>{b.patientName || b.fullName}</strong><small>{b.label} · {dayLabel(b.date)} · {b.durationMin} min · {b.phone}</small></span>
            <span className={`bstatus bstatus-${b.status}`}>{STATUS_LABEL[b.status]}</span>
          </button>
        ))}
      </div>
      {rows.length === 2000 && <p className="empty-note">Seuls les 2000 premiers résultats sont affichés : affinez la recherche.</p>}
    </div>
  </>;
}
