import { trpc } from "@/lib/trpc";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarPlus, Check, ChevronLeft, MessageCircle, X } from "lucide-react";
import { buildIcs, formatLongDate, getService, normalizePhone } from "@shared/booking";
import { useSiteConfig } from "@/lib/siteConfig";

type Step = "service" | "slot" | "details" | "done";
type Confirmed = { ref: string; serviceId: string; date: string; time: string; durationMin: number; label: string };

const dayParts = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...o, timeZone: "UTC" }).format(dt);
  return { weekday: f({ weekday: "short" }).replace(".", ""), day: d, month: f({ month: "short" }).replace(".", "") };
};

export default function BookingModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>("service");
  const site = useSiteConfig();
  const [serviceId, setServiceId] = useState<string>("");
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [form, setForm] = useState({ fullName: "", phone: "", patientName: "", email: "", note: "", website: "" });
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);

  const slots = trpc.booking.slots.useQuery({ serviceId }, { enabled: step !== "service" && step !== "done", staleTime: 15_000 });
  const create = trpc.booking.create.useMutation();
  const cancel = trpc.booking.cancel.useMutation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const days = slots.data ?? [];
  const openDays = useMemo(() => days.filter(d => d.times.length > 0), [days]);

  // Pre-select the first day with room as soon as slots arrive.
  useEffect(() => {
    if (step === "slot" && !date && openDays.length) setDate(openDays[0].date);
  }, [step, date, openDays]);

  const times = days.find(d => d.date === date)?.times ?? [];
  const service = getService(serviceId, site.services) ?? site.services[0];

  const pickService = (id: string) => {
    setServiceId(id);
    setDate(null);
    setTime(null);
    setStep("slot");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!date || !time) return setStep("slot");
    if (form.fullName.trim().length < 2) return setError("Indiquez votre nom.");
    if (!normalizePhone(form.phone)) return setError("Indiquez un numéro valide (ex. 06 12 34 56 78).");
    try {
      const res = await create.mutateAsync({ serviceId, date, time, ...form });
      setConfirmed(res as Confirmed);
      setStep("done");
    } catch (err: any) {
      if (err?.data?.code === "CONFLICT") {
        setTime(null);
        setStep("slot");
        slots.refetch();
        setError("Ce créneau vient d’être pris. Choisissez-en un autre.");
      } else {
        setError(err?.message?.includes("[") ? "Une erreur est survenue. Réessayez." : err?.message ?? "Une erreur est survenue.");
      }
    }
  };

  const downloadIcs = () => {
    if (!confirmed) return;
    const blob = new Blob([buildIcs(confirmed)], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rendez-vous-${confirmed.ref}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doCancel = async () => {
    if (!confirmed || !window.confirm("Annuler ce rendez-vous ?")) return;
    try {
      await cancel.mutateAsync({ ref: confirmed.ref, phone: form.phone });
      setCancelled(true);
    } catch {
      setError("Annulation impossible. Contactez le cabinet.");
    }
  };

  const waHref = confirmed && site.whatsapp
    ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(
        `Bonjour, je confirme mon rendez-vous (${confirmed.label}) le ${formatLongDate(confirmed.date)} à ${confirmed.time}. Réf. ${confirmed.ref}`,
      )}`
    : null;

  const back = () => setStep(step === "details" ? "slot" : "service");
  const stepNo = { service: 1, slot: 2, details: 3, done: 3 }[step];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={dialogRef} className="booking-modal bk" data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby="bk-title" onClick={e => e.stopPropagation()}>
        <button ref={closeRef} className="modal-close" onClick={onClose} aria-label="Fermer"><X size={18} /></button>

        {step !== "done" && (
          <div className="bk-head">
            {step !== "service" && <button className="bk-back" onClick={back} aria-label="Retour"><ChevronLeft size={16} /></button>}
            <div className="bk-progress" aria-label={`Étape ${stepNo} sur 3`}>
              {[1, 2, 3].map(n => <span key={n} className={n <= stepNo ? "on" : ""} />)}
            </div>
          </div>
        )}

        {step === "service" && <>
          <div className="eyebrow"><span className="eyebrow-dot"></span> Première rencontre</div>
          <h3 id="bk-title">Quel rendez-vous ?</h3>
          <p className="bk-lead">Choisissez le type de consultation. Vous pourrez toujours en parler avec le cabinet ensuite.</p>
          <div className="bk-list">
            {site.services.map(s => (
              <button key={s.id} className="bk-option" onClick={() => pickService(s.id)}>
                <span><strong>{s.label}</strong><small>{s.detail}</small></span>
                <em>{s.durationMin} min</em>
              </button>
            ))}
          </div>
        </>}

        {step === "slot" && <>
          <h3 id="bk-title">Choisir un créneau</h3>
          <p className="bk-lead">{service.label}, {service.durationMin} min, Tanger</p>
          {error && <p className="bk-error" role="alert">{error}</p>}
          {slots.isLoading && <p className="bk-muted">Chargement des disponibilités…</p>}
          {slots.isError && <p className="bk-error" role="alert">La réservation en ligne est momentanément indisponible. <button className="bk-link" onClick={() => slots.refetch()}>Réessayer</button>
            {(site.contact.phone || site.whatsapp) && <><br />Vous pouvez aussi prendre rendez-vous directement :{" "}
              {site.contact.phone && <a href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>{site.contact.phone}</a>}
              {site.contact.phone && site.whatsapp && " ou "}
              {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}.</>}</p>}
          {slots.data && openDays.length === 0 && <p className="bk-muted">Aucun créneau disponible pour le moment. Contactez le cabinet directement.</p>}
          {openDays.length > 0 && <>
            <div className="bk-days" role="listbox" aria-label="Jours disponibles">
              {openDays.map(d => {
                const p = dayParts(d.date);
                return (
                  <button key={d.date} role="option" aria-selected={date === d.date} className={`bk-day ${date === d.date ? "on" : ""}`}
                    onClick={() => { setDate(d.date); setTime(null); }}>
                    <small>{p.weekday}</small><strong>{p.day}</strong><small>{p.month}</small>
                  </button>
                );
              })}
            </div>
            <div className="bk-times" role="listbox" aria-label="Heures disponibles">
              {times.map(t => (
                <button key={t} role="option" aria-selected={time === t} className={`bk-time ${time === t ? "on" : ""}`} onClick={() => setTime(t)}>{t}</button>
              ))}
            </div>
            <button className="button button-dark full" disabled={!date || !time} onClick={() => { setError(null); setStep("details"); }}>Continuer</button>
          </>}
        </>}

        {step === "details" && date && time && <>
          <h3 id="bk-title">Vos coordonnées</h3>
          <p className="bk-lead bk-recap"><Check size={14} /> {service.label}, {formatLongDate(date)} à {time}</p>
          <form className="bk-form" onSubmit={submit} noValidate>
            <label>Votre nom<input autoComplete="name" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} required /></label>
            <label>Téléphone / WhatsApp<input type="tel" inputMode="tel" autoComplete="tel" placeholder="06 12 34 56 78" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required /></label>
            <label>Prénom du patient <span>(si différent)</span><input value={form.patientName} onChange={e => setForm({ ...form, patientName: e.target.value })} /></label>
            <label>Email <span>(facultatif)</span><input type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
            <label>Un mot pour le cabinet <span>(facultatif)</span><textarea rows={2} maxLength={1000} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
            <input className="bk-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
            {error && <p className="bk-error" role="alert">{error}</p>}
            <button className="button button-coral full" type="submit" disabled={create.isPending}>{create.isPending ? "Réservation…" : "Confirmer le rendez-vous"}</button>
            <p className="bk-fine">En confirmant, vous acceptez que ces informations servent uniquement à gérer ce rendez-vous. <a href="/confidentialite" target="_blank" rel="noopener">Politique de confidentialité</a></p>
          </form>
        </>}

        {step === "done" && confirmed && <div className="bk-done">
          <span className="bk-check"><Check size={22} /></span>
          <h3 id="bk-title">{cancelled ? "Rendez-vous annulé" : "C’est confirmé."}</h3>
          {cancelled ? <p className="bk-lead">Le créneau a été libéré. Vous pouvez en réserver un autre à tout moment.</p> : <>
            <p className="bk-lead">{confirmed.label}<br /><strong>{formatLongDate(confirmed.date)} à {confirmed.time}</strong></p>
            <p className="bk-ref">Référence <strong>{confirmed.ref}</strong></p>
            {error && <p className="bk-error" role="alert">{error}</p>}
            <div className="bk-actions">
              <button className="button button-dark full" onClick={downloadIcs}><CalendarPlus size={16} /> Ajouter au calendrier</button>
              {waHref && <a className="button button-coral full" href={waHref} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Prévenir le cabinet sur WhatsApp</a>}
            </div>
            <button className="bk-link" onClick={doCancel} disabled={cancel.isPending}>Annuler ce rendez-vous</button>
          </>}
          <button className="bk-link" onClick={onClose}>Fermer</button>
        </div>}
      </div>
    </div>
  );
}
