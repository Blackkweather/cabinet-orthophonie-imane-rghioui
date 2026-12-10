import SiteLayout, { useBooking } from "@/components/SiteLayout";
import { CABINET, SERVICES, openingHoursLines } from "@shared/booking";
import { Link } from "wouter";
import { PAGES } from "@shared/seo";
import { MessageCircle, Phone } from "lucide-react";

const seo = PAGES[3];

function ContactContent() {
  const book = useBooking();
  return <>
    <section className="page-hero" style={{ "--hero": "url('/assets/photo-contact.webp')", "--hero-pos": "center 50%" } as React.CSSProperties}>
      <div className="page-hero-copy">
        <div className="eyebrow light"><span className="eyebrow-dot"></span> Rendez-vous</div>
        <h1>On commence<br/><i>quand vous êtes prêt.</i></h1>
        <p>Un premier échange suffit pour comprendre votre besoin et choisir la meilleure façon d’avancer.</p>
        <div className="hero-actions"><button className="button button-coral" onClick={book}>Choisir un créneau</button></div>
      </div>
    </section>
    <section className="story-section light-section">
      <div className="section-kicker">Réserver en ligne</div>
      <div className="story-grid">
        <div><h2>Trois façons<br/><i>de commencer.</i></h2></div>
        <div className="story-text">
          <p>Choisissez le type de rendez-vous, un jour et une heure : la réservation est confirmée immédiatement, et vous pouvez l’annuler à tout moment avec votre référence.</p>
          <ul className="service-list">
            {SERVICES.map(s => <li key={s.id}><strong>{s.label}</strong><span>{s.detail} · {s.durationMin} min</span></li>)}
          </ul>
          <div className="contact-actions">
            <button className="button button-dark" onClick={book}>Prendre rendez-vous</button>
            {CABINET.phone && <a className="button button-outline" href={`tel:${CABINET.phone.replace(/\s/g, "")}`}><Phone size={16}/> Appeler</a>}
            {CABINET.whatsapp && <a className="button button-coral" href={`https://wa.me/${CABINET.whatsapp}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/> WhatsApp</a>}
          </div>
          <p className="cancel-hint">Un empêchement ? <Link href="/annuler">Annuler un rendez-vous</Link>.</p>
          {(CABINET.phone || CABINET.email || CABINET.streetAddress || CABINET.showHours) && (
            <div className="contact-details">
              {CABINET.streetAddress && <p><strong>Adresse</strong><br />{CABINET.mapsUrl ? <a href={CABINET.mapsUrl} target="_blank" rel="noopener noreferrer">{CABINET.streetAddress}</a> : CABINET.streetAddress}</p>}
              {CABINET.phone && <p><strong>Téléphone</strong><br /><a href={`tel:${CABINET.phone.replace(/\s/g, "")}`}>{CABINET.phone}</a></p>}
              {CABINET.email && <p><strong>Email</strong><br /><a href={`mailto:${CABINET.email}`}>{CABINET.email}</a></p>}
              {CABINET.showHours && <p><strong>Horaires</strong><br />{openingHoursLines().map(l => <span key={l}>{l}<br /></span>)}</p>}
            </div>
          )}
        </div>
      </div>
    </section>
  </>;
}

export default function Contact() {
  return <SiteLayout seo={seo}><ContactContent /></SiteLayout>;
}
