import SiteLayout from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { MapPin, Stethoscope } from "lucide-react";
import { ContactBand } from "./Home";

const seo = PAGES[2];

export default function Cabinet() {
  return (
    <SiteLayout seo={seo}>
      <section className="page-hero" style={{ "--hero": "url('/assets/hero-cabinet.webp')" } as React.CSSProperties}>
        <div className="page-hero-copy">
          <div className="eyebrow light"><span className="eyebrow-dot"></span> Le cabinet</div>
          <h1>Un lieu calme<br/><i>pour avancer.</i></h1>
          <p>Une lumière douce, des supports adaptés et le temps nécessaire pour que chaque séance ressemble à la personne qui la vit.</p>
        </div>
      </section>
      <section className="cabinet-section">
        <div className="cabinet-image" role="img" aria-label="Patio du cabinet ouvert sur la mer, à Tanger"><div className="image-card"><div className="image-card-label">Le cabinet</div><strong>Un lieu calme<br/>pour avancer.</strong><span>Tanger · Centre-ville</span></div></div>
        <div className="cabinet-copy">
          <div className="section-kicker">Un cadre pensé pour se sentir bien</div>
          <h2>Le temps<br/><i>de chaque séance.</i></h2>
          <p>Le cabinet est pensé comme un lieu rassurant pour les plus jeunes comme pour les adultes : un espace calme, lumineux et confidentiel, où l’on prend le temps d’échanger avant de travailler.</p>
          <div className="mini-info">
            <div><span className="mini-icon"><Stethoscope size={17}/></span><span><strong>Orthophonie</strong><small>Bilan · suivi · guidance</small></span></div>
            <div><span className="mini-icon"><MapPin size={17}/></span><span><strong>Tanger, Maroc</strong><small>Accessible et confidentiel</small></span></div>
          </div>
        </div>
      </section>
      <ContactBand />
    </SiteLayout>
  );
}
