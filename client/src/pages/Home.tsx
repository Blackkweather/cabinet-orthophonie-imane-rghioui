import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowRight, Bell, CalendarDays, Check, ChevronRight, Clock3,
  FileText, HeartHandshake, LayoutDashboard, LogIn, Menu, MapPin, MessageCircle,
  Plus, Search, ShieldCheck, Sparkles, Stethoscope, Users, X
} from "lucide-react";

type View = "site" | "auth" | "dashboard";
type DashboardTab = "overview" | "patients" | "prescriptions" | "agenda";

const patients = [
  { name: "Aya Benjelloun", age: "7 ans", tag: "Suivi langage", status: "Actif", color: "coral" },
  { name: "Yassine El Fassi", age: "11 ans", tag: "Articulation", status: "Bilan à venir", color: "blue" },
  { name: "Meryem Tazi", age: "5 ans", tag: "Déglutition", status: "Actif", color: "sand" },
  { name: "Adam Rami", age: "9 ans", tag: "Lecture", status: "Actif", color: "lilac" },
];

const appointments = [
  { time: "09:00", patient: "Aya Benjelloun", type: "Séance langage", tone: "coral" },
  { time: "10:30", patient: "Yassine El Fassi", type: "Bilan initial", tone: "blue" },
  { time: "14:00", patient: "Meryem Tazi", type: "Suivi déglutition", tone: "sand" },
  { time: "16:30", patient: "Adam Rami", type: "Lecture & fluence", tone: "lilac" },
];

function useScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return progress;
}

function Brand({ light = false }: { light?: boolean }) {
  return <div className={`brand ${light ? "brand-light" : ""}`}><span className="brand-mark"><span></span><span></span><span></span></span><span><strong>imane</strong><em>orthophonie</em></span></div>;
}

function Landing({ onDashboard }: { onDashboard: () => void }) {
  const p = useScrollProgress();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [reduced, setReduced] = useState(false);
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  const layers = useMemo(() => ({
    scene: { transform: `translate3d(0, ${p * -3}%, 0) scale(${1.06 + p * .08})` },
    mid: { transform: `translate3d(${p * 2}%, ${p * -10}%, 0) scale(${1 + p * .22})` },
    near: { transform: `translate3d(${p * 4}%, ${p * -16}%, 0) scale(${1 + p * .42})` },
  }), [p]);

  return <div className="site-shell" style={{ "--scroll": p } as React.CSSProperties}>
    <div className="parallax-stage" aria-hidden="true">
      <div className="parallax-scene" style={layers.scene}></div>
      <div className="parallax-mid" style={layers.mid}><div className="arch-shape"></div><div className="plant-shape"></div></div>
      <div className="parallax-near" style={layers.near}><div className="near-arch"></div><div className="near-leaf leaf-a"></div><div className="near-leaf leaf-b"></div></div>
      <div className="hero-wash"></div>
    </div>
    <header className={`site-header ${p > .03 ? "header-visible" : ""}`}>
      <Brand light={p < .18} />
      <nav className="desktop-nav"><button onClick={() => jump("approche")}>Notre approche</button><button onClick={() => jump("cabinet")}>Le cabinet</button><button onClick={() => jump("contact")}>Contact</button></nav>
      <div className="header-actions"><button className="login-link" onClick={onDashboard}><LogIn size={15}/> Espace pro</button><button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu"><Menu size={20}/></button></div>
    </header>
    {menuOpen && <div className="mobile-menu"><button onClick={() => jump("approche")}>Notre approche</button><button onClick={() => jump("cabinet")}>Le cabinet</button><button onClick={() => jump("contact")}>Contact</button><button onClick={onDashboard}>Espace pro</button></div>}
    <main>
      <section className="hero-section" id="accueil">
        <div className="hero-copy">
          <div className="eyebrow light"><span className="eyebrow-dot"></span> Cabinet d’orthophonie · Tanger</div>
          <h1>Redonner<br/><i>du sens</i><br/>à chaque mot.</h1>
          <p>Un accompagnement doux et précis pour faire grandir la confiance, la communication et les apprentissages.</p>
          <div className="hero-actions"><button className="button button-coral" onClick={() => setBookingOpen(true)}>Prendre rendez-vous <ArrowRight size={17}/></button><button className="text-button light-text" onClick={() => jump("approche")}>Découvrir l’approche <ChevronRight size={16}/></button></div>
        </div>
        <div className="hero-note"><span>01</span><div><strong>Chaque voix<br/>a son rythme.</strong><small>Faire un pas, puis un autre.</small></div></div>
        <div className="scroll-cue"><span></span> Faites défiler pour explorer</div>
      </section>
      <section className="story-section light-section" id="approche">
        <div className="section-kicker">02 — L’approche</div><div className="story-grid"><div><h2>Écouter avant<br/><i>d’accompagner.</i></h2></div><div className="story-text"><p>Au cabinet, chaque séance commence par une écoute attentive : celle de l’enfant, de l’adolescent, de l’adulte — et de son entourage.</p><p>Nous construisons ensemble un suivi sur mesure, avec des objectifs concrets et des outils simples à réutiliser au quotidien.</p><button className="button button-dark" onClick={() => jump("cabinet")}>Notre façon de travailler <ArrowRight size={17}/></button></div></div>
        <div className="principles"><div><HeartHandshake size={22}/><strong>Relation</strong><span>Créer un espace de confiance.</span></div><div><Sparkles size={22}/><strong>Clarté</strong><span>Des étapes visibles et partagées.</span></div><div><Activity size={22}/><strong>Élan</strong><span>Valoriser chaque progrès.</span></div></div>
      </section>
      <section className="cabinet-section" id="cabinet"><div className="cabinet-image"><div className="image-card"><div className="image-card-label">Le cabinet</div><strong>Un lieu calme<br/>pour avancer.</strong><span>Tanger · Centre-ville</span></div></div><div className="cabinet-copy"><div className="section-kicker">03 — Le cabinet</div><h2>Un cadre pensé<br/><i>pour se sentir bien.</i></h2><p>Une lumière douce, des supports adaptés et le temps nécessaire pour que chaque séance ressemble à la personne qui la vit.</p><div className="mini-info"><div><span className="mini-icon"><Stethoscope size={17}/></span><span><strong>Orthophonie</strong><small>Bilan · suivi · guidance</small></span></div><div><span className="mini-icon"><MapPin size={17}/></span><span><strong>Tanger, Maroc</strong><small>Accessible et confidentiel</small></span></div></div></div></section>
      <section className="contact-section" id="contact"><div className="contact-card"><div><div className="section-kicker">04 — Le prochain pas</div><h2>On commence<br/><i>quand vous êtes prêt.</i></h2><p>Un premier échange suffit pour comprendre votre besoin et choisir la meilleure façon d’avancer.</p></div><button className="button button-coral" onClick={() => setBookingOpen(true)}>Parler au cabinet <ArrowRight size={17}/></button></div></section>
    </main>
    <footer><Brand/><span>© 2026 Cabinet d’Orthophonie Imane Rghioui</span><div><button onClick={() => setReduced(!reduced)}>{reduced ? "Animations désactivées" : "Réduire les animations"}</button><button onClick={onDashboard}>Espace professionnel</button></div></footer>
    {bookingOpen && <div className="modal-backdrop" onClick={() => setBookingOpen(false)}><div className="booking-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setBookingOpen(false)}><X size={18}/></button><div className="eyebrow"><span className="eyebrow-dot"></span> Première rencontre</div><h3>Choisir un créneau</h3><p>Réservez votre premier échange avec le cabinet.</p><div className="booking-options"><button><span>Mercredi 18 juin</span><small>10:30 · Bilan initial</small><ChevronRight size={16}/></button><button><span>Jeudi 19 juin</span><small>14:00 · Consultation</small><ChevronRight size={16}/></button><button><span>Vendredi 20 juin</span><small>09:00 · Consultation</small><ChevronRight size={16}/></button></div><button className="button button-dark full">Continuer <ArrowRight size={17}/></button></div></div>}
  </div>;
}

function AuthScreen({ onBack }: { onBack: () => void }) {
  return <div className="auth-shell"><div className="auth-aside"><Brand light/><div><span className="section-kicker">Espace professionnel</span><h1>Un cabinet<br/><i>bien accompagné.</i></h1><p>Retrouvez vos patients, vos prescriptions et votre agenda dans un espace simple et confidentiel.</p></div><small>Cabinet d’Orthophonie Imane Rghioui · Tanger</small></div><div className="auth-panel"><button className="back-link" onClick={onBack}>← Retour au site</button><div className="auth-card"><div className="auth-symbol"><ShieldCheck size={20}/></div><span className="section-kicker">Connexion sécurisée</span><h2>Bon retour, Imane.</h2><p>Connectez-vous avec votre compte Manus pour accéder à votre cabinet.</p><button className="button button-dark full" onClick={() => { localStorage.setItem("imanecare-post-auth", "dashboard"); startLogin(); }}>Se connecter avec Manus <ArrowRight size={17}/></button><div className="auth-footer"><span><ShieldCheck size={14}/> Données protégées</span><span>Accès réservé au cabinet</span></div></div></div></div>;
}

function Dashboard({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<DashboardTab>("overview");
  const [addPatient, setAddPatient] = useState(false);
  const tabs = [{ id: "overview", label: "Vue d’ensemble", icon: LayoutDashboard }, { id: "patients", label: "Patients", icon: Users }, { id: "prescriptions", label: "Prescriptions", icon: FileText }, { id: "agenda", label: "Agenda", icon: CalendarDays }];
  return <div className="dashboard-shell"><aside className="dashboard-sidebar"><Brand/><div className="workspace-switch"><span className="avatar">IR</span><span><strong>Cabinet Imane R.</strong><small>Administratrice</small></span><ChevronRight size={15}/></div><nav>{tabs.map(item => { const Icon = item.icon; return <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id as DashboardTab)}><Icon size={17}/>{item.label}</button> })}</nav><div className="sidebar-bottom"><button><Bell size={17}/> Notifications <span className="badge">3</span></button><button onClick={onBack}><LogIn size={17}/> Retour au site</button></div></aside><div className="dashboard-main"><header className="dashboard-topbar"><div><span className="mobile-brand"><Brand/></span><p className="breadcrumb">Cabinet / <strong>{tabs.find(t => t.id === tab)?.label}</strong></p></div><div className="top-actions"><button className="icon-button"><Search size={18}/></button><button className="profile-button"><span className="avatar avatar-small">IR</span><span>Imane Rghioui</span><ChevronRight size={14}/></button></div></header><div className="dashboard-content">{tab === "overview" && <Overview onAdd={() => setAddPatient(true)}/>} {tab === "patients" && <Patients onAdd={() => setAddPatient(true)}/>} {tab === "prescriptions" && <Prescriptions/>} {tab === "agenda" && <Agenda/>}</div></div>{addPatient && <div className="modal-backdrop" onClick={() => setAddPatient(false)}><div className="dashboard-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setAddPatient(false)}><X size={18}/></button><div className="eyebrow"><span className="eyebrow-dot"></span> Nouveau dossier</div><h3>Ajouter un patient</h3><div className="form-grid"><label>Prénom<input placeholder="Ex. Lina"/></label><label>Nom<input placeholder="Ex. Alaoui"/></label><label>Email parent<input placeholder="parent@email.com"/></label><label>Téléphone<input placeholder="06 00 00 00 00"/></label></div><button className="button button-dark full" onClick={() => setAddPatient(false)}>Créer le dossier <Check size={17}/></button></div></div>}</div>;
}

function Overview({ onAdd }: { onAdd: () => void }) { return <><div className="dashboard-heading"><div><span className="section-kicker">Mardi 17 juin 2026</span><h1>Bonjour Imane <span>✦</span></h1><p>Voici ce qui se passe au cabinet aujourd’hui.</p></div><button className="button button-coral" onClick={onAdd}><Plus size={17}/> Nouveau patient</button></div><div className="stat-grid"><div className="stat-card"><span className="stat-icon coral"><Users size={18}/></span><small>Patients actifs</small><strong>24</strong><em>+3 ce mois</em></div><div className="stat-card"><span className="stat-icon blue"><CalendarDays size={18}/></span><small>Rendez-vous aujourd’hui</small><strong>6</strong><em>2 créneaux libres</em></div><div className="stat-card"><span className="stat-icon sand"><FileText size={18}/></span><small>Prescriptions à revoir</small><strong>4</strong><em>Avant vendredi</em></div><div className="stat-card"><span className="stat-icon lilac"><Activity size={18}/></span><small>Suivis en cours</small><strong>18</strong><em>92% assiduité</em></div></div><div className="dashboard-columns"><div className="panel"><div className="panel-heading"><div><h3>Prochains rendez-vous</h3><p>Votre journée en un coup d’œil</p></div><button className="link-button">Voir l’agenda <ArrowRight size={15}/></button></div><div className="appointment-list">{appointments.map(a => <div className="appointment-row" key={a.time}><span className={`time-pill ${a.tone}`}>{a.time}</span><span className="patient-avatar">{a.patient.split(" ").map(n => n[0]).join("")}</span><span className="appointment-name"><strong>{a.patient}</strong><small>{a.type}</small></span><span className="appointment-action"><MessageCircle size={16}/></span></div>)}</div></div><div className="panel progress-panel"><div className="panel-heading"><div><h3>Suivi de l’activité</h3><p>Ce mois-ci</p></div><span className="trend">+12%</span></div><div className="fake-chart"><div className="chart-line"></div>{["S1","S2","S3","S4"].map((x,i)=><span style={{left:`${i*29+4}%`}} key={x}>{x}</span>)}</div><div className="chart-foot"><strong>58 séances</strong><span>vs. 52 le mois dernier</span></div></div></div></> }
function Patients({ onAdd }: { onAdd: () => void }) { return <><div className="dashboard-heading"><div><span className="section-kicker">Gestion du cabinet</span><h1>Patients</h1><p>Retrouvez les dossiers et l’historique de chaque suivi.</p></div><button className="button button-coral" onClick={onAdd}><Plus size={17}/> Nouveau patient</button></div><div className="filter-row"><div className="search-box"><Search size={17}/><input placeholder="Rechercher un patient..."/></div><button className="filter-button">Tous les statuts <ChevronRight size={15}/></button></div><div className="panel table-panel"><div className="table-header"><span>Patient</span><span>Objectif de suivi</span><span>Statut</span><span>Dernière séance</span><span></span></div>{patients.map(p => <div className="patient-row" key={p.name}><span className="patient-cell"><span className={`patient-avatar ${p.color}`}>{p.name.split(" ").map(n => n[0]).join("")}</span><span><strong>{p.name}</strong><small>{p.age}</small></span></span><span className="muted-cell">{p.tag}</span><span><span className={`status status-${p.status === "Actif" ? "active" : "pending"}`}>{p.status}</span></span><span className="muted-cell">Il y a 2 jours</span><button className="row-more"><ChevronRight size={16}/></button></div>)}</div></> }
function Prescriptions() { return <><div className="dashboard-heading"><div><span className="section-kicker">Suivi médical</span><h1>Prescriptions</h1><p>Centralisez les recommandations et documents des patients.</p></div><button className="button button-coral"><Plus size={17}/> Ajouter une prescription</button></div><div className="prescription-grid">{[{title:"Bilan orthophonique", patient:"Aya Benjelloun", date:"12 juin 2026", type:"Bilan initial"},{title:"Compte-rendu séance", patient:"Meryem Tazi", date:"10 juin 2026", type:"Suivi"},{title:"Recommandation pédiatre", patient:"Yassine El Fassi", date:"08 juin 2026", type:"Document externe"}].map(x => <div className="prescription-card" key={x.title}><div className="doc-icon"><FileText size={20}/></div><div><span>{x.type}</span><h3>{x.title}</h3><p>{x.patient} · {x.date}</p></div><button><ChevronRight size={16}/></button></div>)}</div></> }
function Agenda() { return <><div className="dashboard-heading"><div><span className="section-kicker">Organisation</span><h1>Agenda</h1><p>Planifiez vos séances et gardez une vue claire de la semaine.</p></div><button className="button button-coral"><Plus size={17}/> Nouveau rendez-vous</button></div><div className="calendar-bar"><button>‹</button><strong>17 — 23 juin 2026</strong><button>›</button><span className="calendar-view">Semaine <ChevronRight size={14}/></span></div><div className="agenda-grid"><div className="agenda-times">{["09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00"].map(t=><span key={t}>{t}</span>)}</div><div className="agenda-day"><div className="day-header"><span>MAR</span><strong>17</strong></div>{appointments.map((a,i)=><div className={`agenda-event ${a.tone}`} style={{top:`${i*102+68}px`}} key={a.time}><strong>{a.time} · {a.patient}</strong><span>{a.type}</span></div>)}</div><div className="agenda-empty"><div className="day-header"><span>MER</span><strong>18</strong></div><div className="empty-state"><CalendarDays size={20}/><span>Aucun rendez-vous</span></div></div></div></> }

export default function Home() {
  const { isAuthenticated } = useAuth();
  const dashboardRoute = window.location.pathname === "/dashboard";
  const [view, setView] = useState<View>(dashboardRoute ? "auth" : window.location.pathname === "/auth" ? "auth" : "site");
  useEffect(() => {
    if (dashboardRoute) {
      setView(isAuthenticated ? "dashboard" : "auth");
      return;
    }
    if (isAuthenticated && localStorage.getItem("imanecare-post-auth") === "dashboard") {
      localStorage.removeItem("imanecare-post-auth");
      setView("dashboard");
    }
  }, [dashboardRoute, isAuthenticated]);
  if (view === "site") return <Landing onDashboard={() => setView("auth")} />;
  if (view === "auth") return <AuthScreen onBack={() => setView("site")} />;
  return <Dashboard onBack={() => setView("site")} />;
}
