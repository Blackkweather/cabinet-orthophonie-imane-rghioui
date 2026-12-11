import Brand from "@/components/Brand";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { addDays, formatLongDate, nowInCabinet, toMinutes, weekdayOf } from "@shared/booking";
import { CalendarClock, CalendarDays, FileText, LayoutDashboard, LogIn, PenLine, Settings as SettingsIcon, Users, X } from "lucide-react";
import { useMemo, useState } from "react";
import { BookingEditor, BookingsTab } from "./pro/Bookings";
import { ContentTab } from "./pro/Content";
import { PatientFile, PatientsTab } from "./pro/Patients";
import { SettingsTab } from "./pro/Settings";
import { Heading, STATUS_LABEL, dayLabel, initials, monday, toneFor, type Booking, type PatientRow } from "./pro/shared";

type Tab = "overview" | "agenda" | "bookings" | "patients" | "content" | "settings";

const TABS = [
  { id: "overview", label: "Vue d’ensemble", icon: LayoutDashboard },
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  { id: "bookings", label: "Rendez-vous", icon: CalendarClock },
  { id: "patients", label: "Patients", icon: Users },
  { id: "content", label: "Contenu du site", icon: PenLine },
  { id: "settings", label: "Réglages", icon: SettingsIcon },
] as const;

type EditorState = { booking: Booking | null; seed?: { date?: string; time?: string; patient?: PatientRow } } | null;

function DatabaseBanner() {
  const status = trpc.admin.status.useQuery(undefined, { refetchInterval: 60_000 });
  if (!status.data || status.data.database) return null;
  return (
    <div className="bk-error" role="alert" style={{ margin: "0 0 20px" }}>
      <strong>La base de données n’est pas connectée.</strong> Les rendez-vous, les patients et les réglages ne peuvent pas être chargés ni enregistrés. Ajoutez la variable <code>DATABASE_URL</code> sur l’hébergeur, puis redéployez.
    </div>
  );
}

export default function ProDashboard({ onBack }: { onBack: () => void }) {
  const { logout } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [editor, setEditor] = useState<EditorState>(null);
  const [file, setFile] = useState<number | "new" | null>(null);

  const openBooking = (b: Booking) => { setFile(null); setEditor({ booking: b }); };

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
          <DatabaseBanner />
          {tab === "overview" && <Overview go={setTab} onOpen={openBooking} />}
          {tab === "agenda" && <Agenda onOpen={openBooking} onNew={seed => setEditor({ booking: null, seed })} />}
          {tab === "bookings" && <BookingsTab onOpen={openBooking} onNew={() => setEditor({ booking: null })} />}
          {tab === "patients" && <PatientsTab onOpen={setFile} onNew={() => setFile("new")} />}
          {tab === "content" && <ContentTab />}
          {tab === "settings" && <SettingsTab />}
        </div>
      </div>
      {file !== null && (
        <PatientFile
          id={file === "new" ? null : file}
          onClose={() => setFile(null)}
          onBook={p => { setFile(null); setEditor({ booking: null, seed: { patient: p } }); }}
          onOpenBooking={openBooking}
        />
      )}
      {editor && <BookingEditor key={editor.booking?.id ?? "new"} booking={editor.booking} seed={editor.seed} onClose={() => setEditor(null)} />}
    </div>
  );
}

function Overview({ go, onOpen }: { go: (t: Tab) => void; onOpen: (b: Booking) => void }) {
  const today = nowInCabinet().date;
  const week = trpc.admin.bookings.list.useQuery({ from: today, to: addDays(today, 13), statuses: ["confirmed", "done", "no_show"] });
  const counts = trpc.admin.patients.counts.useQuery();
  const services = trpc.admin.settings.get.useQuery().data?.settings.services.map(s => s.id) ?? [];
  const rows = week.data ?? [];
  const todays = rows.filter(b => b.date === today);
  const next7 = rows.filter(b => b.date <= addDays(today, 6) && b.status === "confirmed");
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const max = Math.max(1, ...days.map(d => rows.filter(b => b.date === d).length));
  const nowMin = nowInCabinet().minutes;
  const upcoming = rows.filter(b => b.status === "confirmed" && (b.date > today || (b.date === today && toMinutes(b.time) + b.durationMin > nowMin))).slice(0, 6);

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
        <div className="panel-heading"><div><h3>Prochains rendez-vous</h3><p>Les 14 prochains jours</p></div><button className="link-button" onClick={() => go("bookings")}>Tout voir</button></div>
        {week.isError && <p className="bk-error" role="alert">Impossible de charger l’agenda.</p>}
        {!week.isLoading && upcoming.length === 0 && <p className="empty-note">Aucun rendez-vous à venir.</p>}
        <div className="appointment-list">
          {upcoming.map(b => (
            <button className="appointment-row" key={b.id} onClick={() => onOpen(b)}>
              <span className={`time-pill ${toneFor(b.serviceId, services)}`}>{b.time}</span>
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

const HOURS_START = 8 * 60, HOURS_END = 20 * 60, PX = 64 / 60;

function Agenda({ onOpen, onNew }: { onOpen: (b: Booking) => void; onNew: (seed: { date: string; time: string }) => void }) {
  const today = nowInCabinet().date;
  const [start, setStart] = useState(monday(today));
  const [withSunday, setWithSunday] = useState(false);
  const count = withSunday ? 7 : 6;
  const days = Array.from({ length: count }, (_, i) => addDays(start, i));
  const q = trpc.admin.bookings.list.useQuery({ from: days[0], to: days[count - 1], statuses: ["confirmed", "done", "no_show"] });
  const cfg = trpc.admin.settings.get.useQuery();
  const ids = cfg.data?.settings.services.map(s => s.id) ?? [];
  const byDay = useMemo(() => new Map(days.map(d => [d, (q.data ?? []).filter(b => b.date === d)])), [q.data, start, count]);
  const hours = Array.from({ length: (HOURS_END - HOURS_START) / 60 }, (_, i) => HOURS_START / 60 + i);
  const range = `${dayLabel(days[0])} – ${dayLabel(days[count - 1])}`;

  return <>
    <Heading kicker="Organisation" title="Agenda" sub="Cliquez sur un rendez-vous pour le gérer, ou sur une zone libre pour en créer un." />
    <div className="calendar-bar">
      <button aria-label="Semaine précédente" onClick={() => setStart(addDays(start, -7))}>‹</button>
      <strong>{range}</strong>
      <button aria-label="Semaine suivante" onClick={() => setStart(addDays(start, 7))}>›</button>
      <button className="calendar-view" onClick={() => setStart(monday(today))}>Aujourd’hui</button>
      <label className="check cal-check"><input type="checkbox" checked={withSunday} onChange={e => setWithSunday(e.target.checked)} /> Dimanche</label>
    </div>
    {q.isError && <p className="bk-error" role="alert">Impossible de charger l’agenda.</p>}
    <div className="week-agenda" style={{ "--cols": days.length } as React.CSSProperties}>
      <div className="wk-corner"></div>
      {days.map(d => <div key={d} className={`wk-head ${d === today ? "today" : ""}`}><span>{dayLabel(d).split(" ")[0]}</span><strong>{Number(d.slice(8))}</strong></div>)}
      <div className="wk-times">{hours.map(h => <span key={h} style={{ height: 64 }}>{String(h).padStart(2, "0")}:00</span>)}</div>
      {days.map(d => {
        const open = (cfg.data?.settings.hours[weekdayOf(d)] ?? []) as Array<[string, string]>;
        const closed: Array<[number, number]> = [];
        let cursor = HOURS_START;
        for (const [o, c] of open) { if (toMinutes(o) > cursor) closed.push([cursor, Math.min(toMinutes(o), HOURS_END)]); cursor = Math.max(cursor, toMinutes(c)); }
        if (cursor < HOURS_END) closed.push([cursor, HOURS_END]);
        const blocks = (cfg.data?.closures ?? []).filter(c => d >= c.startDate && d <= c.endDate).map(c => [c.startTime ? toMinutes(c.startTime) : HOURS_START, c.endTime ? toMinutes(c.endTime) : HOURS_END, c.reason] as const);
        return (
          <div key={d} className="wk-col" style={{ height: hours.length * 64 }} onClick={e => {
            if (e.target !== e.currentTarget && !(e.target as HTMLElement).classList.contains("wk-closed")) return;
            const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
            const min = Math.floor((HOURS_START + y / PX) / 30) * 30;
            onNew({ date: d, time: `${String(Math.floor(min / 60)).padStart(2, "0")}:${min % 60 ? "30" : "00"}` });
          }}>
            {closed.map(([a, b]) => b > a && <div key={a} className="wk-closed" style={{ top: (a - HOURS_START) * PX, height: (b - a) * PX }} />)}
            {blocks.map(([a, b, why], i) => <div key={`c${i}`} className="wk-block" title={why ?? "Fermé"} style={{ top: (Math.max(a, HOURS_START) - HOURS_START) * PX, height: (Math.min(b, HOURS_END) - Math.max(a, HOURS_START)) * PX }}><span>{why || "Fermé"}</span></div>)}
            {(byDay.get(d) ?? []).map(b => (
              <button key={b.id} className={`wk-event ${toneFor(b.serviceId, ids)} st-${b.status}`} style={{ top: (toMinutes(b.time) - HOURS_START) * PX, height: Math.max(26, b.durationMin * PX - 2) }} onClick={() => onOpen(b)}>
                <strong>{b.time} · {b.patientName || b.fullName}</strong><span>{b.label}{b.status !== "confirmed" ? ` · ${STATUS_LABEL[b.status]}` : ""}</span>
              </button>
            ))}
          </div>
        );
      })}
    </div>
    {q.data && q.data.length === 0 && <p className="empty-note">Aucun rendez-vous cette semaine.</p>}
  </>;
}
