import SiteLayout from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { useSiteConfig } from "@/lib/siteConfig";
import { Mail, MapPin, MessageCircle, Phone, Stethoscope } from "lucide-react";
import Rich from "@/components/Rich";
import { useContent, useT } from "@/lib/content";
import { pageImage } from "@shared/content";
import { ContactBand } from "./Home";

const seo = PAGES[2];

export default function Cabinet() {
  const site = useSiteConfig();
  const t = useT();
  const img = pageImage(useContent(), "cabinet");
  return (
    <SiteLayout seo={seo}>
      <section className="page-hero" style={{ "--hero": `url('${img.url}')`, "--hero-pos": img.pos } as React.CSSProperties}>
        <div className="page-hero-copy">
          <div className="eyebrow light"><span className="eyebrow-dot"></span> Le cabinet</div>
          <h1><Rich text={t("cabinet.hero.title")} /></h1>
          <p>{t("cabinet.hero.lead")}</p>
        </div>
      </section>
      <section className="cabinet-section">
        <div className="cabinet-image" role="img" aria-label="Illustration d’une terrasse de Tanger face à la mer"><div className="image-card"><div className="image-card-label">Nous trouver</div><strong>Quartier Nasr,<br/>Tanger.</strong><span>2ème étage, Bureau N°8</span></div></div>
        <div className="cabinet-copy">
          <div className="section-kicker">Informations pratiques</div>
          <h2><Rich text={t("cabinet.info.title")} /></h2>
          <p>{t("cabinet.info.text")}</p>
          <div className="mini-info">
            <div><span className="mini-icon"><Stethoscope size={17}/></span><span><strong>Orthophonie</strong><small>Bilan, rééducation, guidance parentale</small></span></div>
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
