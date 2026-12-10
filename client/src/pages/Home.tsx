import SiteLayout, { useBooking } from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { CABINET } from "@shared/booking";
import { CONDITIONS } from "@shared/conditions";
import { ClipboardCheck, MapPin, Route, Stethoscope, Users } from "lucide-react";
import { Link } from "wouter";

const seo = PAGES[0];

function HomeContent() {
  const book = useBooking();
  return <>
    <div className="parallax-stage" aria-hidden="true">
      <div className="parallax-scene"></div>
      <div className="parallax-mid"><div className="arch-shape"></div><div className="plant-shape"></div></div>
      <div className="parallax-near"><div className="near-arch"></div><div className="near-leaf leaf-a"></div><div className="near-leaf leaf-b"></div></div>
      <div className="hero-wash"></div>
    </div>
    <section className="hero-section" id="accueil">
      <div className="hero-copy">
        <div className="eyebrow light"><span className="eyebrow-dot"></span> Cabinet d’orthophonie · Tanger</div>
        <h1>Redonner<br/><i>du sens</i><br/>à chaque mot.</h1>
        <p>Une parole confiante, une communication fluide, une vie meilleure : bilan et rééducation de la voix, de la parole et du langage, pour les enfants, les adolescents et les adultes.</p>
        <div className="hero-actions"><button className="button button-coral" onClick={book}>Prendre rendez-vous</button><Link className="text-button light-text" href="/approche">Découvrir l’approche</Link></div>
      </div>
      <div className="hero-note"><span>01</span><div><strong>Chaque voix<br/>a son rythme.</strong><small>Faire un pas, puis un autre.</small></div></div>
      <div className="scroll-cue"><span></span> Faites défiler pour explorer</div>
    </section>
    <section className="story-section light-section" id="approche">
      <div className="section-kicker">02 — L’approche</div>
      <div className="story-grid">
        <div><h2>Écouter avant<br/><i>d’accompagner.</i></h2></div>
        <div className="story-text">
          <p>Nous croyons que pouvoir s’exprimer est la clé de l’inclusion sociale. Chaque prise en charge s’appuie sur les protocoles scientifiques les plus récents et sur une évaluation précise de l’origine du trouble.</p>
          <p>Un suivi se construit avec la personne et avec ses proches : les parents sont guidés pour soutenir l’enfant à la maison.</p>
          <Link className="button button-dark" href="/approche">Notre façon de travailler</Link>
        </div>
      </div>
      <div className="principles">
        <div><ClipboardCheck size={22}/><strong>Un bilan précis</strong><span>Des batteries d’évaluation modernes.</span></div>
        <div><Route size={22}/><strong>Un plan sur mesure</strong><span>Un programme propre à chaque cas.</span></div>
        <div><Users size={22}/><strong>Les parents guidés</strong><span>Des outils pour continuer à la maison.</span></div>
      </div>
    </section>
    <section className="story-section light-section conditions-home" id="troubles">
      <div className="section-kicker">Ce que nous accompagnons</div>
      <h2>Chaque trouble,<br/><i>sa propre réponse.</i></h2>
      <div className="cond-cards">
        {CONDITIONS.map(c => <Link key={c.slug} className="cond-card" href={`/troubles/${c.slug}`}><strong>{c.name}</strong><span>{c.lead}</span></Link>)}
      </div>
    </section>
    <section className="cabinet-section" id="cabinet">
      <div className="cabinet-image" role="img" aria-label="Illustration d’une terrasse de Tanger face à la mer"><div className="image-card"><div className="image-card-label">Le cabinet</div><strong>À Tanger,<br/>quartier Nasr.</strong><span>Beni Makada</span></div></div>
      <div className="cabinet-copy">
        <div className="section-kicker">03 — Le cabinet</div>
        <h2>Un cabinet<br/><i>près de chez vous.</i></h2>
        <p>Le cabinet d’Imane Rghioui vous accueille au quartier Nasr, à Tanger, sur rendez-vous : bilan, rééducation individualisée et guidance parentale.</p>
        <div className="mini-info">
          <div><span className="mini-icon"><Stethoscope size={17}/></span><span><strong>Orthophonie</strong><small>Bilan · suivi · guidance</small></span></div>
          <div><span className="mini-icon"><MapPin size={17}/></span><span><strong>Quartier Nasr, Tanger</strong><small>{CABINET.streetAddress.replace(/^Quartier Nasr, /, "").replace(/, Tanger$/, "")}</small></span></div>
        </div>
        <Link className="button button-dark cabinet-link" href="/cabinet">Découvrir le cabinet</Link>
      </div>
    </section>
    <ContactBand />
  </>;
}

export function ContactBand() {
  const book = useBooking();
  return (
    <section className="contact-section" id="contact">
      <div className="contact-card">
        <div>
          <div className="section-kicker">04 — Le prochain pas</div>
          <h2>On commence<br/><i>quand vous êtes prêt.</i></h2>
          <p>Un premier échange suffit pour comprendre votre besoin et choisir la meilleure façon d’avancer.</p>
        </div>
        <button className="button button-coral" onClick={book}>Parler au cabinet</button>
      </div>
    </section>
  );
}

export default function Home() {
  return <SiteLayout seo={seo}><HomeContent /></SiteLayout>;
}
