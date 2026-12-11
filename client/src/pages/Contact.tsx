import SiteLayout, { useBooking } from "@/components/SiteLayout";
import { useSiteConfig } from "@/lib/siteConfig";
import { Link } from "wouter";
import { PAGES } from "@shared/seo";
import { MessageCircle, Phone } from "lucide-react";

const seo = PAGES[3];

function ContactContent() {
  const book = useBooking();
  const site = useSiteConfig();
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
            {site.services.map(s => <li key={s.id}><strong>{s.label}</strong><span>{s.detail ? `${s.detail}, ` : ""}{s.durationMin} min</span></li>)}
          </ul>
          <div className="contact-actions">
            <button className="button button-dark" onClick={book}>Prendre rendez-vous</button>
            {site.contact.phone && <a className="button button-outline" href={`tel:${site.contact.phone.replace(/\s/g, "")}`}><Phone size={16}/> Appeler</a>}
            {site.contact.whatsapp && <a className="button button-coral" href={`https://wa.me/${site.contact.whatsapp}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/> WhatsApp</a>}
          </div>
          <p className="cancel-hint">Un empêchement ? <Link href="/annuler">Annuler un rendez-vous</Link>.</p>
          {(site.contact.phone || site.contact.email || site.contact.streetAddress || site.hoursLines.length > 0) && (
            <div className="contact-details">
              {site.contact.streetAddress && <p><strong>Adresse</strong><br />{site.contact.mapsUrl ? <a href={site.contact.mapsUrl} target="_blank" rel="noopener noreferrer">{site.contact.streetAddress}</a> : site.contact.streetAddress}</p>}
              {site.contact.phone && <p><strong>Téléphone</strong><br /><a href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>{site.contact.phone}</a></p>}
              {site.contact.email && <p><strong>Email</strong><br /><a href={`mailto:${site.contact.email}`}>{site.contact.email}</a></p>}
              {site.hoursLines.length > 0 && <p><strong>Horaires</strong><br />{site.hoursLines.map(l => <span key={l}>{l}<br /></span>)}</p>}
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
