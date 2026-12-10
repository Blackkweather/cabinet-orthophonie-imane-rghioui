import SiteLayout from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { useSiteConfig } from "@/lib/siteConfig";
import { Mail, MapPin, MessageCircle, Phone, Stethoscope } from "lucide-react";
import { ContactBand } from "./Home";

const seo = PAGES[2];

export default function Cabinet() {
  const site = useSiteConfig();
  return (
    <SiteLayout seo={seo}>
      <section className="page-hero" style={{ "--hero": "url('/assets/hero-cabinet.webp')" } as React.CSSProperties}>
        <div className="page-hero-copy">
          <div className="eyebrow light"><span className="eyebrow-dot"></span> Le cabinet</div>
          <h1>Le cabinet<br/><i>d’Imane Rghioui.</i></h1>
          <p>Un cabinet d’orthophonie au quartier Nasr, à Tanger : voix, parole, langage et communication, de l’enfance à l’âge adulte.</p>
        </div>
      </section>
      <section className="cabinet-section">
        <div className="cabinet-image" role="img" aria-label="Illustration d’une terrasse de Tanger face à la mer"><div className="image-card"><div className="image-card-label">Nous trouver</div><strong>Quartier Nasr,<br/>Tanger.</strong><span>2ème étage · Bureau N°8</span></div></div>
        <div className="cabinet-copy">
          <div className="section-kicker">Informations pratiques</div>
          <h2>Venir<br/><i>au cabinet.</i></h2>
          <p>Le cabinet reçoit sur rendez-vous. Vous pouvez réserver en ligne, par téléphone ou par WhatsApp.</p>
          <div className="mini-info">
            <div><span className="mini-icon"><Stethoscope size={17}/></span><span><strong>Orthophonie</strong><small>Bilan · rééducation · guidance parentale</small></span></div>
            <div><span className="mini-icon"><MapPin size={17}/></span><span><strong>Adresse</strong><small>{site.contact.streetAddress}</small></span></div>
            <div><span className="mini-icon"><Phone size={17}/></span><span><strong>Téléphone</strong><small><a href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>{site.contact.phone}</a></small></span></div>
            <div><span className="mini-icon"><MessageCircle size={17}/></span><span><strong>WhatsApp</strong><small><a href={`https://wa.me/${site.contact.whatsapp}`} target="_blank" rel="noopener noreferrer">Écrire au cabinet</a></small></span></div>
            <div><span className="mini-icon"><Mail size={17}/></span><span><strong>Email</strong><small><a href={`mailto:${site.contact.email}`}>{site.contact.email}</a></small></span></div>
          </div>
        </div>
      </section>
      <ContactBand />
    </SiteLayout>
  );
}
