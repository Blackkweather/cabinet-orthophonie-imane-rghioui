import { trpc } from "@/lib/trpc";
import { nowInCabinet } from "@shared/booking";
import { Check, Download, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ErrorLine, Heading, TIME_OPTIONS, shortDate, type SettingsData } from "./shared";

type Draft = SettingsData["settings"];
type Win = [string, string];
const DAYS = [[1, "Lundi"], [2, "Mardi"], [3, "Mercredi"], [4, "Jeudi"], [5, "Vendredi"], [6, "Samedi"], [0, "Dimanche"]] as const;
const DURATIONS = [30, 60, 90, 120, 150, 180, 240];
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 20);

export function SettingsTab() {
  const q = trpc.admin.settings.get.useQuery();
  if (q.isLoading) return <p className="empty-note">Chargement…</p>;
  if (!q.data) return <ErrorLine error={q.error} />;
  return <SettingsForm initial={q.data.settings} closures={q.data.closures} />;
}

function SettingsForm({ initial, closures }: { initial: Draft; closures: SettingsData["closures"] }) {
  const utils = trpc.useUtils();
  const [d, setD] = useState<Draft>(initial);
  const [saved, setSaved] = useState(false);
  const savedIds = new Set(initial.services.map(s => s.id));
  const save = trpc.admin.settings.save.useMutation({ onSuccess: r => { setD(r); setSaved(true); utils.admin.settings.invalidate(); utils.booking.config.invalidate(); } });
  const change = (fn: (x: Draft) => Draft) => { setSaved(false); setD(fn); };

  const setWins = (day: number, wins: Win[]) => change(x => ({ ...x, hours: { ...x.hours, [day]: wins } }));
  const winsOf = (day: number) => (d.hours[day] ?? []) as Win[];

  return <>
    <Heading kicker="Configuration" title="Réglages" sub="Horaires, types de rendez-vous, règles de réservation, coordonnées et fermetures. Tout est appliqué immédiatement au site." action={
      <button className="button button-coral" disabled={save.isPending} onClick={() => save.mutate(d as never)}>{save.isPending ? "Enregistrement…" : <>Enregistrer <Check size={16} /></>}</button>
    } />
    <ErrorLine error={save.error} />
    {saved && <p className="bk-ok" role="status">Réglages enregistrés : le site utilise déjà les nouvelles valeurs.</p>}

    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>Horaires d’ouverture</h3><p>Les créneaux réservables en ligne se calculent à partir de ces plages (pas de 30 minutes).</p></div></div>
      {DAYS.map(([day, name]) => {
        const wins = winsOf(day);
        return (
          <div className="hours-row" key={day}>
            <strong>{name}</strong>
            <div className="hours-wins">
              {!wins.length && <span className="muted-small">Fermé</span>}
              {wins.map((w, i) => (
                <span className="hours-win" key={i}>
                  <select aria-label={`${name} ouverture`} value={w[0]} onChange={e => setWins(day, wins.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))}>{TIME_OPTIONS.map(t => <option key={t}>{t}</option>)}</select>
                  <span>–</span>
                  <select aria-label={`${name} fermeture`} value={w[1]} onChange={e => setWins(day, wins.map((x, j) => (j === i ? [x[0], e.target.value] : x)))}>{TIME_OPTIONS.map(t => <option key={t}>{t}</option>)}</select>
                  <button className="row-more" aria-label="Retirer la plage" onClick={() => setWins(day, wins.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
                </span>
              ))}
              {wins.length < 4 && <button className="chip-button" onClick={() => setWins(day, [...wins, wins.length ? [wins[wins.length - 1][1], "19:00"] : ["09:00", "13:00"]])}><Plus size={13} /> Plage</button>}
            </div>
          </div>
        );
      })}
    </div>

    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>Types de rendez-vous</h3><p>Ce que les patients peuvent réserver. Un type désactivé disparaît du site mais reste visible dans l’historique.</p></div></div>
      {d.services.map((s, i) => {
        const upd = (patch: Partial<typeof s>) => change(x => ({ ...x, services: x.services.map((y, j) => (j === i ? { ...y, ...patch } : y)) }));
        return (
          <div className="service-row" key={s.id}>
            <label className="check"><input type="checkbox" checked={s.active} onChange={e => upd({ active: e.target.checked })} /> Actif</label>
            <input aria-label="Nom du service" value={s.label} maxLength={60} onChange={e => upd({ label: e.target.value })} />
            <input aria-label="Description" value={s.detail} maxLength={120} placeholder="Description courte" onChange={e => upd({ detail: e.target.value })} />
            <select aria-label="Durée" value={s.durationMin} onChange={e => upd({ durationMin: Number(e.target.value) })}>{DURATIONS.map(m => <option key={m} value={m}>{m} min</option>)}</select>
            {savedIds.has(s.id)
              ? <span className="row-more-spacer" />
              : <button className="row-more" aria-label="Retirer ce service" onClick={() => change(x => ({ ...x, services: x.services.filter((_, j) => j !== i) }))}><Trash2 size={14} /></button>}
          </div>
        );
      })}
      <button className="chip-button" onClick={() => change(x => ({ ...x, services: [...x.services, { id: `${slug("service") }-${Math.random().toString(36).slice(2, 7)}`, label: "Nouveau service", detail: "", durationMin: 30, active: true }] }))}><Plus size={13} /> Ajouter un type</button>
    </div>

    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>Règles de réservation</h3><p>Limites appliquées aux réservations faites en ligne.</p></div></div>
      <div className="form-grid">
        <label>Délai minimum avant un rendez-vous (heures)<input type="number" min={0} max={72} value={Math.round(d.minLeadMinutes / 60)} onChange={e => change(x => ({ ...x, minLeadMinutes: Math.max(0, Number(e.target.value) || 0) * 60 }))} /></label>
        <label>Réservable jusqu’à (jours à l’avance)<input type="number" min={1} max={180} value={d.horizonDays} onChange={e => change(x => ({ ...x, horizonDays: Number(e.target.value) || 1 }))} /></label>
        <label>Rendez-vous à venir max. par numéro<input type="number" min={1} max={20} value={d.maxUpcomingPerPhone} onChange={e => change(x => ({ ...x, maxUpcomingPerPhone: Number(e.target.value) || 1 }))} /></label>
      </div>
    </div>

    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>Coordonnées publiques</h3><p>Affichées sur le site (contact, pied de page, mentions légales).</p></div></div>
      <div className="form-grid">
        <label>Téléphone<input value={d.contact.phone} onChange={e => change(x => ({ ...x, contact: { ...x.contact, phone: e.target.value } }))} /></label>
        <label>WhatsApp (chiffres, avec indicatif)<input inputMode="numeric" placeholder="212666883530" value={d.contact.whatsapp} onChange={e => change(x => ({ ...x, contact: { ...x.contact, whatsapp: e.target.value.replace(/\D/g, "") } }))} /></label>
        <label className="span2">Email<input type="email" value={d.contact.email} onChange={e => change(x => ({ ...x, contact: { ...x.contact, email: e.target.value } }))} /></label>
        <label className="span2">Adresse<input value={d.contact.streetAddress} onChange={e => change(x => ({ ...x, contact: { ...x.contact, streetAddress: e.target.value } }))} /></label>
        <label className="span2">Lien Google Maps<input type="url" placeholder="https://maps.app.goo.gl/…" value={d.contact.mapsUrl} onChange={e => change(x => ({ ...x, contact: { ...x.contact, mapsUrl: e.target.value } }))} /></label>
        <label className="span2 check"><input type="checkbox" checked={d.contact.showHours} onChange={e => change(x => ({ ...x, contact: { ...x.contact, showHours: e.target.checked } }))} /> Afficher les horaires d’ouverture sur le site</label>
      </div>
    </div>

    <ClosuresBlock closures={closures} />
    <AccountBlock />
  </>;
}

function ClosuresBlock({ closures }: { closures: SettingsData["closures"] }) {
  const utils = trpc.useUtils();
  const add = trpc.admin.settings.addClosure.useMutation({ onSuccess: () => { utils.admin.settings.invalidate(); utils.booking.invalidate(); setReason(""); } });
  const remove = trpc.admin.settings.removeClosure.useMutation({ onSuccess: () => { utils.admin.settings.invalidate(); utils.booking.invalidate(); } });
  const today = nowInCabinet().date;
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [partial, setPartial] = useState(false);
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("13:00");
  const [reason, setReason] = useState("");

  return (
    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>Fermetures et congés</h3><p>Bloquez des jours ou des heures : les créneaux concernés ne sont plus proposés en ligne. Les rendez-vous déjà pris ne sont pas modifiés.</p></div></div>
      <form className="closure-form" onSubmit={e => { e.preventDefault(); add.mutate({ startDate: start, endDate: partial ? start : end, startTime: partial ? from : null, endTime: partial ? to : null, reason }); }}>
        <label>Du<input type="date" required value={start} onChange={e => { setStart(e.target.value); if (end < e.target.value) setEnd(e.target.value); }} /></label>
        {!partial && <label>Au<input type="date" required min={start} value={end} onChange={e => setEnd(e.target.value)} /></label>}
        {partial && <><label>De<select value={from} onChange={e => setFrom(e.target.value)}>{TIME_OPTIONS.map(t => <option key={t}>{t}</option>)}</select></label><label>À<select value={to} onChange={e => setTo(e.target.value)}>{TIME_OPTIONS.map(t => <option key={t}>{t}</option>)}</select></label></>}
        <label className="check"><input type="checkbox" checked={partial} onChange={e => setPartial(e.target.checked)} /> Seulement certaines heures</label>
        <label className="grow">Motif (privé)<input value={reason} maxLength={160} placeholder="Congés, formation…" onChange={e => setReason(e.target.value)} /></label>
        <button className="button button-coral" type="submit" disabled={add.isPending}><Plus size={15} /> Ajouter</button>
      </form>
      <ErrorLine error={add.error ?? remove.error} />
      {!closures.length && <p className="empty-note">Aucune fermeture à venir.</p>}
      <ul className="journal">
        {closures.map(c => (
          <li key={c.id}>
            <div>
              <strong>{c.startDate === c.endDate ? shortDate(c.startDate) : `${shortDate(c.startDate)} → ${shortDate(c.endDate)}`}{c.startTime ? ` · ${c.startTime}–${c.endTime}` : " · journée entière"}</strong>
              <button className="row-more" aria-label="Supprimer la fermeture" disabled={remove.isPending} onClick={() => remove.mutate({ id: c.id })}><Trash2 size={14} /></button>
            </div>
            {c.reason && <p>{c.reason}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AccountBlock() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [done, setDone] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const change = trpc.admin.account.changePassword.useMutation({ onSuccess: () => { setDone(true); setCurrent(""); setNext(""); setAgain(""); } });
  const utils = trpc.useUtils();
  const [exporting, setExporting] = useState(false);

  const backup = async () => {
    setExporting(true);
    try {
      const data = await utils.admin.backup.fetch();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = `sauvegarde-cabinet-${nowInCabinet().date}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally { setExporting(false); }
  };

  return <>
    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>Mon mot de passe</h3><p>Changez-le vous-même, quand vous voulez. Choisissez une phrase d’au moins 10 caractères, que vous n’utilisez nulle part ailleurs.</p></div></div>
      <form className="form-grid" onSubmit={e => {
        e.preventDefault(); setDone(false);
        if (next !== again) return setMismatch(true);
        setMismatch(false); change.mutate({ current, next });
      }}>
        <label className="span2">Mot de passe actuel<input type="password" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} /></label>
        <label>Nouveau mot de passe<input type="password" autoComplete="new-password" required minLength={10} value={next} onChange={e => setNext(e.target.value)} /></label>
        <label>Confirmer<input type="password" autoComplete="new-password" required minLength={10} value={again} onChange={e => setAgain(e.target.value)} /></label>
        <div className="span2"><button className="button button-dark" disabled={change.isPending}>{change.isPending ? "Enregistrement…" : "Changer le mot de passe"}</button></div>
      </form>
      <ErrorLine error={change.error} />
      {mismatch && <p className="bk-error" role="alert">Les deux mots de passe ne sont pas identiques.</p>}
      {done && <p className="bk-ok" role="status">Mot de passe changé. Utilisez-le à la prochaine connexion.</p>}
    </div>

    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>Sauvegarde de mes données</h3><p>Téléchargez un fichier avec vos rendez-vous, vos patients, vos réglages et vos textes. Il est confidentiel : gardez-le en lieu sûr, par exemple sur un disque dur à vous.</p></div></div>
      <button className="button button-dark" disabled={exporting} onClick={backup}><Download size={15} /> {exporting ? "Préparation…" : "Télécharger une sauvegarde"}</button>
    </div>
  </>;
}
