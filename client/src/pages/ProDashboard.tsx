import Brand from "@/components/Brand";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { AppRouter } from "../../../server/routers";
import type { inferRouterOutputs } from "@trpc/server";
import { CABINET, OPENING_HOURS, addDays, formatLongDate, nowInCabinet, toMinutes, weekdayOf } from "@shared/booking";
import { CalendarDays, Check, FileText, LayoutDashboard, LogIn, Plus, Search, Users, X, Phone, Trash2, Pencil, Archive, RotateCcw } from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useMemo, useRef, useState } from "react";

type Out = inferRouterOutputs<AppRouter>;
type Booking = Out["admin"]["bookings"][number];
type PatientRow = Out["admin"]["patients"]["list"][number];
type Tab = "overview" | "patients" | "prescriptions" | "agenda";

const TABS = [
  { id: "overview", label: "Vue d’ensemble", icon: LayoutDashboard },
  { id: "patients", label: "Patients", icon: Users },
  { id: "prescriptions", label: "Prescriptions", icon: FileText },
  { id: "agenda", label: "Agenda", icon: CalendarDays },
] as const;

const TONE: Record<string, string> = { bilan: "coral", suivi: "blue", parents: "sand" };
const monday = (date: string) => addDays(date, -((weekdayOf(date) + 6) % 7));
const initials = (name: string) => name.split(/\s+/).filter(Boolean).map(n => n[0]).slice(0, 2).join("").toUpperCase();
const age = (year: number | null) => (year ? `${new Date().getFullYear() - year} ans` : "—");
const dayLabel = (date: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));

export default function ProDashboard({ onBack }: { onBack: () => void }) {
  const { logout } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [patientModal, setPatientModal] = useState<PatientRow | "new" | null>(null);
  const [detail, setDetail] = useState<Booking | null>(null);

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Brand />
        <div className="workspace-switch"><span className="avatar">IR</span><span><strong>Cabinet Imane R.</strong><small>Administratrice</small></span></div>
        <nav aria-label="Espace professionnel">
          {TABS.map(t => { const Icon = t.icon; return <button key={t.id} className={tab === t.id ? "active" : ""} aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}><Icon size={17} />{t.label}</button>; })}
        </nav>
        <div className="sidebar-bottom">
          <button onClick={onBack}><LogIn size={17} /> Retour au site</button>
          <button onClick={() => logout()}><X size={17} /> Se déconnecter</button>
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div><span className="mobile-brand"><Brand /></span><p className="breadcrumb">Cabinet / <strong>{TABS.find(t => t.id === tab)?.label}</strong></p></div>
          <div className="top-actions"><span className="profile-button"><span className="avatar avatar-small">IR</span><span>Imane Rghioui</span></span><button className="mobile-only link-button" onClick={() => logout()}>Déconnexion</button></div>
        </header>
        <nav className="mobile-tabs" aria-label="Espace professionnel">
          {TABS.map(t => <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => setTab(t.id)}>{t.label}</button>)}
        </nav>
        <div className="dashboard-content">
          {tab === "overview" && <Overview go={setTab} onOpen={setDetail} />}
          {tab === "patients" && <Patients onEdit={setPatientModal} />}
          {tab === "prescriptions" && <Prescriptions />}
          {tab === "agenda" && <Agenda onOpen={setDetail} />}
        </div>
      </div>
      {patientModal && <PatientModal patient={patientModal === "new" ? null : patientModal} onClose={() => setPatientModal(null)} />}
      {detail && <BookingDetail booking={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function Heading({ kicker, title, sub, action }: { kicker: string; title: React.ReactNode; sub: string; action?: React.ReactNode }) {
  return <div className="dashboard-heading"><div><span className="section-kicker">{kicker}</span><h1>{title}</h1><p>{sub}</p></div>{action}</div>;
}

function Overview({ go, onOpen }: { go: (t: Tab) => void; onOpen: (b: Booking) => void }) {
  const today = nowInCabinet().date;
  const week = trpc.admin.bookings.useQuery({ from: today, to: addDays(today, 13) });
  const counts = trpc.admin.patients.counts.useQuery();
  const rows = week.data ?? [];
  const todays = rows.filter(b => b.date === today);
  const next7 = rows.filter(b => b.date <= addDays(today, 6));
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const max = Math.max(1, ...days.map(d => rows.filter(b => b.date === d).length));
  const nowMin = nowInCabinet().minutes;
  const upcoming = rows.filter(b => b.date > today || (b.date === today && toMinutes(b.time) + b.durationMin > nowMin)).slice(0, 6);

  return <>
    <Heading kicker={formatLongDate(today)} title={<>Bonjour Imane <span>✦</span></>} sub="Voici ce qui se passe au cabinet." />
    <div className="stat-grid">
      <div className="stat-card"><span className="stat-icon coral"><CalendarDays size={18} /></span><small>Rendez-vous aujourd’hui</small><strong>{week.isLoading ? "…" : todays.length}</strong><em>{todays.length ? `Prochain à ${todays.find(b => toMinutes(b.time) >= nowMin)?.time ?? todays[todays.length - 1].time}` : "Aucun pour le moment"}</em></div>
      <div className="stat-card"><span className="stat-icon blue"><CalendarDays size={18} /></span><small>Sur 7 jours</small><strong>{week.isLoading ? "…" : next7.length}</strong><em>rendez-vous confirmés</em></div>
      <div className="stat-card"><span className="stat-icon sand"><Users size={18} /></span><small>Patients actifs</small><strong>{counts.data?.active ?? "…"}</strong><em>suivis en cours</em></div>
      <div className="stat-card"><span className="stat-icon lilac"><FileText size={18} /></span><small>Dossiers en attente</small><strong>{counts.data?.pending ?? "…"}</strong><em>à compléter</em></div>
    </div>
    <div className="dashboard-columns">
      <div className="panel">
        <div className="panel-heading"><div><h3>Prochains rendez-vous</h3><p>Les 14 prochains jours</p></div><button className="link-button" onClick={() => go("agenda")}>Voir l’agenda</button></div>
        {week.isError && <p className="bk-error" role="alert">Impossible de charger l’agenda.</p>}
        {!week.isLoading && upcoming.length === 0 && <p className="empty-note">Aucun rendez-vous à venir.</p>}
        <div className="appointment-list">
          {upcoming.map(b => (
            <button className="appointment-row" key={b.ref} onClick={() => onOpen(b)}>
              <span className={`time-pill ${TONE[b.serviceId]}`}>{b.time}</span>
              <span className="patient-avatar">{initials(b.patientName || b.fullName)}</span>
              <span className="appointment-name"><strong>{b.patientName || b.fullName}</strong><small>{b.label} · {dayLabel(b.date)}</small></span>
            </button>
          ))}
        </div>
      </div>
      <div className="panel progress-panel">
        <div className="panel-heading"><div><h3>Semaine à venir</h3><p>Rendez-vous par jour</p></div></div>
        <div className="week-bars" role="img" aria-label="Rendez-vous par jour sur 7 jours">
          {days.map(d => { const n = rows.filter(b => b.date === d).length; return <div key={d}><span className="bar" style={{ height: `${Math.max(4, (n / max) * 100)}%` }} title={`${n} rendez-vous`}></span><small>{dayLabel(d).split(" ")[0]}</small><b>{n}</b></div>; })}
        </div>
        <div className="chart-foot"><strong>{next7.length} séances</strong><span>sur les 7 prochains jours</span></div>
      </div>
    </div>
  </>;
}

function Patients({ onEdit }: { onEdit: (p: PatientRow | "new") => void }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "pending" | "archived" | "all">("all");
  const utils = trpc.useUtils();
  const q = trpc.admin.patients.list.useQuery({ search: search || undefined, status: status === "all" ? undefined : status });
  const update = trpc.admin.patients.update.useMutation({ onSuccess: () => { utils.admin.patients.list.invalidate(); utils.admin.patients.counts.invalidate(); } });
  const rows = q.data ?? [];

  return <>
    <Heading kicker="Gestion du cabinet" title="Patients" sub="Retrouvez les dossiers et l’historique de chaque suivi." action={<button className="button button-coral" onClick={() => onEdit("new")}><Plus size={17} /> Nouveau patient</button>} />
    <div className="filter-row">
      <div className="search-box"><Search size={17} /><input aria-label="Rechercher un patient" placeholder="Rechercher un patient…" value={search} onChange={e => setSearch(e.target.value)} /></div>
      <select className="filter-button" aria-label="Filtrer par statut" value={status} onChange={e => setStatus(e.target.value as typeof status)}>
        <option value="all">Dossiers ouverts</option><option value="active">Actifs</option><option value="pending">En attente</option><option value="archived">Archivés</option>
      </select>
    </div>
    <div className="panel table-panel">
      <div className="table-header"><span>Patient</span><span>Objectif de suivi</span><span>Statut</span><span>Contact</span><span></span></div>
      {q.isLoading && <p className="empty-note">Chargement…</p>}
      {q.isError && <p className="bk-error" role="alert">Impossible de charger les patients.</p>}
      {!q.isLoading && rows.length === 0 && <p className="empty-note">{search ? "Aucun résultat." : "Aucun patient pour l’instant. Créez le premier dossier."}</p>}
      {rows.map(p => (
        <div className="patient-row" key={p.id}>
          <span className="patient-cell"><span className="patient-avatar">{initials(`${p.firstName} ${p.lastName}`)}</span><span><strong>{p.firstName} {p.lastName}</strong><small>{age(p.birthYear)}{p.guardianName ? ` · ${p.guardianName}` : ""}</small></span></span>
          <span className="muted-cell">{p.objective || "—"}</span>
          <span><span className={`status status-${p.status === "active" ? "active" : "pending"}`}>{{ active: "Actif", pending: "En attente", archived: "Archivé" }[p.status]}</span></span>
          <span className="muted-cell">{p.phone || p.email || "—"}</span>
          <span className="row-actions">
            <button className="row-more" aria-label={`Modifier ${p.firstName} ${p.lastName}`} onClick={() => onEdit(p)}><Pencil size={15} /></button>
            {p.status === "archived"
              ? <button className="row-more" aria-label="Restaurer" disabled={update.isPending} onClick={() => update.mutate({ id: p.id, data: { status: "active" } })}><RotateCcw size={15} /></button>
              : <button className="row-more" aria-label="Archiver" disabled={update.isPending} onClick={() => window.confirm(`Archiver le dossier de ${p.firstName} ${p.lastName} ?`) && update.mutate({ id: p.id, data: { status: "archived" } })}><Archive size={15} /></button>}
          </span>
        </div>
      ))}
    </div>
  </>;
}

function Prescriptions() {
  return <>
    <Heading kicker="Suivi médical" title="Prescriptions" sub="Centralisez les recommandations et documents des patients." />
    <div className="panel"><p className="empty-note"><strong>Bientôt disponible.</strong> Le dépôt de documents médicaux demande un stockage chiffré dédié : il sera ajouté avec une politique de conservation claire. En attendant, utilisez le champ « Notes » du dossier patient.</p></div>
  </>;
}

const HOURS_START = 9 * 60, HOURS_END = 19 * 60, PX = 64 / 60;

function Agenda({ onOpen }: { onOpen: (b: Booking) => void }) {
  const today = nowInCabinet().date;
  const [start, setStart] = useState(monday(today));
  const days = Array.from({ length: 6 }, (_, i) => addDays(start, i));
  const q = trpc.admin.bookings.useQuery({ from: days[0], to: days[5] });
  const byDay = useMemo(() => new Map(days.map(d => [d, (q.data ?? []).filter(b => b.date === d)])), [q.data, start]);
  const hours = Array.from({ length: (HOURS_END - HOURS_START) / 60 }, (_, i) => HOURS_START / 60 + i);
  const range = `${dayLabel(days[0])} – ${dayLabel(days[5])}`;

  return <>
    <Heading kicker="Organisation" title="Agenda" sub="Les réservations en ligne apparaissent ici dès qu’elles sont confirmées." />
    <div className="calendar-bar">
      <button aria-label="Semaine précédente" onClick={() => setStart(addDays(start, -7))}>‹</button>
      <strong>{range}</strong>
      <button aria-label="Semaine suivante" onClick={() => setStart(addDays(start, 7))}>›</button>
      <button className="calendar-view" onClick={() => setStart(monday(today))}>Aujourd’hui</button>
    </div>
    {q.isError && <p className="bk-error" role="alert">Impossible de charger l’agenda.</p>}
    <div className="week-agenda" style={{ "--cols": days.length } as React.CSSProperties}>
      <div className="wk-corner"></div>
      {days.map(d => <div key={d} className={`wk-head ${d === today ? "today" : ""}`}><span>{dayLabel(d).split(" ")[0]}</span><strong>{Number(d.slice(8))}</strong></div>)}
      <div className="wk-times">{hours.map(h => <span key={h} style={{ height: 64 }}>{String(h).padStart(2, "0")}:00</span>)}</div>
      {days.map(d => {
        const open = OPENING_HOURS[weekdayOf(d)] ?? [];
        const closed: Array<[number, number]> = [];
        let cursor = HOURS_START;
        for (const [o, c] of open) { if (toMinutes(o) > cursor) closed.push([cursor, toMinutes(o)]); cursor = Math.max(cursor, toMinutes(c)); }
        if (cursor < HOURS_END) closed.push([cursor, HOURS_END]);
        return (
          <div key={d} className="wk-col" style={{ height: hours.length * 64 }}>
            {closed.map(([a, b]) => <div key={a} className="wk-closed" style={{ top: (a - HOURS_START) * PX, height: (b - a) * PX }} />)}
            {(byDay.get(d) ?? []).map(b => (
              <button key={b.ref} className={`wk-event ${TONE[b.serviceId]}`} style={{ top: (toMinutes(b.time) - HOURS_START) * PX, height: Math.max(26, b.durationMin * PX - 2) }} onClick={() => onOpen(b)}>
                <strong>{b.time} · {b.patientName || b.fullName}</strong><span>{b.label}</span>
              </button>
            ))}
          </div>
        );
      })}
    </div>
    {q.data && q.data.length === 0 && <p className="empty-note">Aucun rendez-vous cette semaine.</p>}
  </>;
}

function BookingDetail({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box);
  const utils = trpc.useUtils();
  const cancel = trpc.admin.cancelBooking.useMutation({ onSuccess: () => { utils.admin.bookings.invalidate(); onClose(); } });
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={box} className="dashboard-modal" role="dialog" aria-modal="true" aria-label="Détail du rendez-vous" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        <div className="eyebrow"><span className="eyebrow-dot"></span> {booking.label}</div>
        <h3>{formatLongDate(booking.date)} · {booking.time}</h3>
        <dl className="detail-list">
          <div><dt>Contact</dt><dd>{booking.fullName}</dd></div>
          {booking.patientName && <div><dt>Patient</dt><dd>{booking.patientName}</dd></div>}
          <div><dt>Téléphone</dt><dd><a href={`tel:${booking.phone}`}><Phone size={13} /> {booking.phone}</a></dd></div>
          {booking.email && <div><dt>Email</dt><dd><a href={`mailto:${booking.email}`}>{booking.email}</a></dd></div>}
          {booking.note && <div><dt>Message</dt><dd>{booking.note}</dd></div>}
          <div><dt>Durée</dt><dd>{booking.durationMin} min</dd></div>
          <div><dt>Référence</dt><dd>{booking.ref}</dd></div>
        </dl>
        {cancel.error && <p className="bk-error" role="alert">{cancel.error.message}</p>}
        <button className="button button-dark full danger" disabled={cancel.isPending} onClick={() => window.confirm("Annuler ce rendez-vous ? Le créneau sera libéré.") && cancel.mutate({ ref: booking.ref })}><Trash2 size={15} /> Annuler le rendez-vous</button>
      </div>
    </div>
  );
}

function PatientModal({ patient, onClose }: { patient: PatientRow | null; onClose: () => void }) {
  const box = useRef<HTMLFormElement>(null);
  useFocusTrap(box);
  const utils = trpc.useUtils();
  const done = () => { utils.admin.patients.list.invalidate(); utils.admin.patients.counts.invalidate(); onClose(); };
  const create = trpc.admin.patients.create.useMutation({ onSuccess: done });
  const update = trpc.admin.patients.update.useMutation({ onSuccess: done });
  const [f, setF] = useState({
    firstName: patient?.firstName ?? "", lastName: patient?.lastName ?? "", birthYear: patient?.birthYear ? String(patient.birthYear) : "",
    guardianName: patient?.guardianName ?? "", phone: patient?.phone ?? "", email: patient?.email ?? "", objective: patient?.objective ?? "",
    notes: patient?.notes ?? "", status: patient?.status ?? "active",
  });
  const error = (create.error ?? update.error)?.message;
  const pending = create.isPending || update.isPending;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      firstName: f.firstName, lastName: f.lastName, birthYear: f.birthYear ? Number(f.birthYear) : null,
      guardianName: f.guardianName, phone: f.phone, email: f.email, objective: f.objective, notes: f.notes,
    };
    if (patient) update.mutate({ id: patient.id, data: { ...data, status: f.status as "active" | "pending" | "archived" } });
    else create.mutate(data);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form ref={box} className="dashboard-modal wide" onClick={e => e.stopPropagation()} onSubmit={submit} role="dialog" aria-modal="true" aria-label={patient ? "Modifier le dossier" : "Nouveau dossier"}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
        <div className="eyebrow"><span className="eyebrow-dot"></span> {patient ? "Dossier patient" : "Nouveau dossier"}</div>
        <h3>{patient ? `${patient.firstName} ${patient.lastName}` : "Ajouter un patient"}</h3>
        <div className="form-grid">
          <label>Prénom<input required value={f.firstName} onChange={set("firstName")} autoFocus /></label>
          <label>Nom<input required value={f.lastName} onChange={set("lastName")} /></label>
          <label>Année de naissance<input inputMode="numeric" pattern="[0-9]{4}" placeholder="2017" value={f.birthYear} onChange={set("birthYear")} /></label>
          <label>Parent / tuteur<input value={f.guardianName} onChange={set("guardianName")} /></label>
          <label>Téléphone<input type="tel" placeholder="06 00 00 00 00" value={f.phone} onChange={set("phone")} /></label>
          <label>Email<input type="email" value={f.email} onChange={set("email")} /></label>
          <label className="span2">Objectif de suivi<input value={f.objective} onChange={set("objective")} placeholder="Ex. Articulation, lecture…" /></label>
          <label className="span2">Notes<textarea rows={3} maxLength={2000} value={f.notes} onChange={set("notes")} /></label>
          {patient && <label className="span2">Statut<select value={f.status} onChange={set("status")}><option value="active">Actif</option><option value="pending">En attente</option><option value="archived">Archivé</option></select></label>}
        </div>
        {error && <p className="bk-error" role="alert">{error}</p>}
        <button className="button button-dark full" type="submit" disabled={pending}>{pending ? "Enregistrement…" : <>{patient ? "Enregistrer" : "Créer le dossier"} <Check size={17} /></>}</button>
      </form>
    </div>
  );
}
