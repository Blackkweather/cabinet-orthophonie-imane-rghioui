import { trpc } from "@/lib/trpc";
import { nowInCabinet } from "@shared/booking";
import { Archive, CalendarPlus, Check, Download, NotebookPen, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  ErrorLine, Heading, Modal, PATIENT_STATUS_LABEL, STATUS_LABEL, age, downloadCsv, initials, shortDate,
  type Booking, type PatientRow,
} from "./shared";

type Filter = "active" | "pending" | "archived" | "all";

export function PatientsTab({ onOpen, onNew }: { onOpen: (id: number) => void; onNew: () => void }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Filter>("all");
  const utils = trpc.useUtils();
  const q = trpc.admin.patients.list.useQuery({ search: search || undefined, status: status === "all" ? undefined : status });
  const update = trpc.admin.patients.update.useMutation({ onSuccess: () => { utils.admin.patients.invalidate(); } });
  const rows = q.data ?? [];

  return <>
    <Heading kicker="Gestion du cabinet" title="Patients" sub="Ouvrez un dossier pour voir les coordonnées, le journal des séances et l’historique des rendez-vous." action={<button className="button button-coral" onClick={onNew}><Plus size={17} /> Nouveau patient</button>} />
    <div className="filter-row">
      <div className="search-box"><Search size={17} /><input aria-label="Rechercher un patient" placeholder="Nom, parent, téléphone, diagnostic…" value={search} onChange={e => setSearch(e.target.value)} /></div>
      <select className="filter-button" aria-label="Filtrer par statut" value={status} onChange={e => setStatus(e.target.value as Filter)}>
        <option value="all">Dossiers ouverts</option><option value="active">Actifs</option><option value="pending">En attente</option><option value="archived">Archivés</option>
      </select>
      <button className="filter-button" disabled={!rows.length} onClick={() => downloadCsv(`patients-${nowInCabinet().date}.csv`, [["Nom", "Prénom", "Naissance", "Parent / tuteur", "Téléphone", "Email", "Adresse", "École", "Adressé par", "Diagnostic", "Objectif", "Statut", "Notes"], ...rows.map(p => [p.lastName, p.firstName, p.birthYear, p.guardianName, p.phone, p.email, p.address, p.school, p.referredBy, p.diagnosis, p.objective, PATIENT_STATUS_LABEL[p.status], p.notes])])}><Download size={15} /> Exporter</button>
    </div>
    <div className="panel table-panel">
      <div className="table-header"><span>Patient</span><span>Objectif de suivi</span><span>Statut</span><span>Contact</span><span></span></div>
      {q.isLoading && <p className="empty-note">Chargement…</p>}
      <ErrorLine error={q.error} />
      {!q.isLoading && !rows.length && <p className="empty-note">{search ? "Aucun résultat." : "Aucun patient pour l’instant. Créez le premier dossier."}</p>}
      {rows.map(p => (
        <div className="patient-row" key={p.id}>
          <button className="patient-cell as-button" onClick={() => onOpen(p.id)} aria-label={`Ouvrir le dossier de ${p.firstName} ${p.lastName}`}><span className="patient-avatar">{initials(`${p.firstName} ${p.lastName}`)}</span><span><strong>{p.firstName} {p.lastName}</strong><small>{age(p.birthYear)}{p.guardianName ? ` · ${p.guardianName}` : ""}</small></span></button>
          <span className="muted-cell">{p.objective || p.diagnosis || "—"}</span>
          <span><span className={`status status-${p.status === "active" ? "active" : "pending"}`}>{PATIENT_STATUS_LABEL[p.status]}</span></span>
          <span className="muted-cell">{p.phone || p.email || "—"}</span>
          <span className="row-actions">
            {p.status === "archived"
              ? <button className="row-more" aria-label="Restaurer" disabled={update.isPending} onClick={() => update.mutate({ id: p.id, data: { status: "active" } })}><RotateCcw size={15} /></button>
              : <button className="row-more" aria-label="Archiver" disabled={update.isPending} onClick={() => window.confirm(`Archiver le dossier de ${p.firstName} ${p.lastName} ?`) && update.mutate({ id: p.id, data: { status: "archived" } })}><Archive size={15} /></button>}
          </span>
        </div>
      ))}
    </div>
  </>;
}

const EMPTY = { firstName: "", lastName: "", birthYear: "", guardianName: "", phone: "", email: "", address: "", school: "", referredBy: "", diagnosis: "", objective: "", notes: "", status: "active" as "active" | "pending" | "archived" };

/** One modal for a new patient (id === null) or a full patient file. */
export function PatientFile({ id, onClose, onBook, onOpenBooking }: { id: number | null; onClose: () => void; onBook: (p: PatientRow) => void; onOpenBooking: (b: Booking) => void }) {
  const utils = trpc.useUtils();
  const q = trpc.admin.patients.get.useQuery({ id: id ?? 0 }, { enabled: id !== null });
  if (id !== null && q.isLoading) return <Modal label="Dossier patient" onClose={onClose} wide><p className="empty-note">Chargement…</p></Modal>;
  if (id !== null && !q.data) return <Modal label="Dossier patient" onClose={onClose} wide><ErrorLine error={q.error ?? { message: "Dossier introuvable." }} /></Modal>;
  return <FileBody key={id ?? "new"} data={q.data ?? null} onClose={onClose} onBook={onBook} onOpenBooking={onOpenBooking} refresh={() => utils.admin.patients.invalidate()} />;
}

function FileBody({ data, onClose, onBook, onOpenBooking, refresh }: { data: { patient: PatientRow; notes: Array<{ id: number; date: string; content: string }>; bookings: Booking[] } | null; onClose: () => void; onBook: (p: PatientRow) => void; onOpenBooking: (b: Booking) => void; refresh: () => void }) {
  const patient = data?.patient ?? null;
  const [tab, setTab] = useState<"file" | "journal" | "bookings">("file");
  const create = trpc.admin.patients.create.useMutation({ onSuccess: () => { refresh(); onClose(); } });
  const update = trpc.admin.patients.update.useMutation({ onSuccess: () => { refresh(); setSaved(true); } });
  const del = trpc.admin.patients.delete.useMutation({ onSuccess: () => { refresh(); onClose(); } });
  const addNote = trpc.admin.patients.addNote.useMutation({ onSuccess: () => { refresh(); setNote(""); } });
  const delNote = trpc.admin.patients.deleteNote.useMutation({ onSuccess: refresh });
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState("");
  const [noteDate, setNoteDate] = useState(nowInCabinet().date);
  const [f, setF] = useState(patient ? {
    firstName: patient.firstName, lastName: patient.lastName, birthYear: patient.birthYear ? String(patient.birthYear) : "",
    guardianName: patient.guardianName ?? "", phone: patient.phone ?? "", email: patient.email ?? "", address: patient.address ?? "",
    school: patient.school ?? "", referredBy: patient.referredBy ?? "", diagnosis: patient.diagnosis ?? "", objective: patient.objective ?? "",
    notes: patient.notes ?? "", status: patient.status,
  } : EMPTY);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { setSaved(false); setF({ ...f, [k]: e.target.value }); };
  const err = create.error ?? update.error ?? del.error;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const { status, birthYear, ...rest } = f;
    const payload = { ...rest, birthYear: birthYear ? Number(birthYear) : null };
    if (patient) update.mutate({ id: patient.id, data: { ...payload, status } });
    else create.mutate(payload);
  };

  const upcoming = (data?.bookings ?? []).filter(b => b.status === "confirmed" && b.date >= nowInCabinet().date).length;

  return (
    <Modal label={patient ? "Dossier patient" : "Nouveau dossier"} onClose={onClose} wide>
      <div className="eyebrow"><span className="eyebrow-dot"></span> {patient ? "Dossier patient" : "Nouveau dossier"}</div>
      <h3>{patient ? `${patient.firstName} ${patient.lastName}` : "Ajouter un patient"}</h3>
      {patient && <p className="muted-small">{age(patient.birthYear)} · {PATIENT_STATUS_LABEL[patient.status]} · {data!.bookings.length} rendez-vous ({upcoming} à venir) · {data!.notes.length} note(s) de séance</p>}
      {patient && (
        <div className="tab-row" role="tablist">
          {([["file", "Dossier"], ["journal", "Journal des séances"], ["bookings", "Rendez-vous"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}
        </div>
      )}

      {tab === "file" && (
        <form onSubmit={submit}>
          <div className="form-grid">
            <label>Prénom<input required value={f.firstName} onChange={set("firstName")} autoFocus={!patient} /></label>
            <label>Nom<input required value={f.lastName} onChange={set("lastName")} /></label>
            <label>Année de naissance<input inputMode="numeric" pattern="[0-9]{4}" placeholder="2017" value={f.birthYear} onChange={set("birthYear")} /></label>
            <label>Parent / tuteur<input value={f.guardianName} onChange={set("guardianName")} /></label>
            <label>Téléphone<input type="tel" placeholder="06 00 00 00 00" value={f.phone} onChange={set("phone")} /></label>
            <label>Email<input type="email" value={f.email} onChange={set("email")} /></label>
            <label className="span2">Adresse<input value={f.address} onChange={set("address")} /></label>
            <label>École / établissement<input value={f.school} onChange={set("school")} /></label>
            <label>Adressé par (médecin…)<input value={f.referredBy} onChange={set("referredBy")} /></label>
            <label className="span2">Diagnostic / motif<input value={f.diagnosis} onChange={set("diagnosis")} placeholder="Ex. Bégaiement, dyslexie…" /></label>
            <label className="span2">Objectif de suivi<input value={f.objective} onChange={set("objective")} placeholder="Ex. Articulation, lecture…" /></label>
            <label className="span2">Notes générales<textarea rows={4} maxLength={4000} value={f.notes} onChange={set("notes")} /></label>
            {patient && <label className="span2">Statut du dossier<select value={f.status} onChange={set("status")}><option value="active">Actif</option><option value="pending">En attente</option><option value="archived">Archivé</option></select></label>}
          </div>
          <ErrorLine error={err} />
          {saved && <p className="bk-ok" role="status">Dossier enregistré.</p>}
          <div className="modal-actions">
            <button className="button button-dark" type="submit" disabled={create.isPending || update.isPending}>{patient ? "Enregistrer" : "Créer le dossier"} <Check size={16} /></button>
            {patient && <button type="button" className="button button-outline" onClick={() => onBook(patient)}><CalendarPlus size={15} /> Prendre rendez-vous</button>}
            {patient && <button type="button" className="button danger" disabled={del.isPending} onClick={() => window.confirm(`Supprimer définitivement le dossier de ${patient.firstName} ${patient.lastName} et son journal ? Ses rendez-vous sont conservés mais détachés. Cette action est irréversible. Pour garder le dossier, préférez « Archivé ».`) && del.mutate({ id: patient.id })}><Trash2 size={15} /> Supprimer</button>}
          </div>
        </form>
      )}

      {patient && tab === "journal" && <>
        <form className="note-form" onSubmit={e => { e.preventDefault(); addNote.mutate({ patientId: patient.id, date: noteDate, content: note }); }}>
          <div className="move-row">
            <input type="date" aria-label="Date de la séance" value={noteDate} onChange={e => setNoteDate(e.target.value)} required />
            <button className="button button-coral" type="submit" disabled={addNote.isPending || !note.trim()}><NotebookPen size={15} /> Ajouter</button>
          </div>
          <textarea aria-label="Note de séance" rows={3} maxLength={4000} placeholder="Ce qui a été travaillé, progrès, exercices à la maison…" value={note} onChange={e => setNote(e.target.value)} />
          <ErrorLine error={addNote.error} />
        </form>
        {!data!.notes.length && <p className="empty-note">Aucune note de séance pour l’instant.</p>}
        <ul className="journal">
          {data!.notes.map(n => (
            <li key={n.id}>
              <div><strong>{shortDate(n.date)}</strong><button className="row-more" aria-label="Supprimer la note" disabled={delNote.isPending} onClick={() => window.confirm("Supprimer cette note ?") && delNote.mutate({ id: n.id })}><Trash2 size={14} /></button></div>
              <p>{n.content}</p>
            </li>
          ))}
        </ul>
      </>}

      {patient && tab === "bookings" && <>
        <div className="modal-actions"><button className="button button-coral" onClick={() => onBook(patient)}><CalendarPlus size={15} /> Nouveau rendez-vous</button></div>
        {!data!.bookings.length && <p className="empty-note">Aucun rendez-vous pour ce patient. Les rendez-vous pris avec le même numéro de téléphone apparaissent ici.</p>}
        <div className="appointment-list">
          {data!.bookings.map(b => (
            <button key={b.id} className="appointment-row" onClick={() => onOpenBooking(b)}>
              <span className="time-pill sand">{b.time}</span>
              <span className="appointment-name"><strong>{shortDate(b.date)} · {b.label}</strong><small>{b.durationMin} min{b.adminNote ? ` · ${b.adminNote.slice(0, 60)}` : ""}</small></span>
              <span className={`bstatus bstatus-${b.status}`}>{STATUS_LABEL[b.status]}</span>
            </button>
          ))}
        </div>
      </>}
    </Modal>
  );
}
