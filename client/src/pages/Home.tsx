import SiteLayout, { useBooking } from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { Activity, HeartHandshake, MapPin, Sparkles, Stethoscope } from "lucide-react";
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
        <p>Un accompagnement doux et précis pour faire grandir la confiance, la communication et les apprentissages.</p>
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
          <p>Au cabinet, chaque séance commence par une écoute attentive : celle de l’enfant, de l’adolescent, de l’adulte — et de son entourage.</p>
          <p>Nous construisons ensemble un suivi sur mesure, avec des objectifs concrets et des outils simples à réutiliser au quotidien.</p>
          <Link className="button button-dark" href="/approche">Notre façon de travailler</Link>
        </div>
      </div>
      <div className="principles">
        <div><HeartHandshake size={22}/><strong>Relation</strong><span>Créer un espace de confiance.</span></div>
        <div><Sparkles size={22}/><strong>Clarté</strong><span>Des étapes visibles et partagées.</span></div>
        <div><Activity size={22}/><strong>Élan</strong><span>Valoriser chaque progrès.</span></div>
      </div>
    </section>
    <section className="cabinet-section" id="cabinet">
      <div className="cabinet-image" role="img" aria-label="Patio du cabinet ouvert sur la mer, à Tanger"><div className="image-card"><div className="image-card-label">Le cabinet</div><strong>Un lieu calme<br/>pour avancer.</strong><span>Tanger · Centre-ville</span></div></div>
      <div className="cabinet-copy">
        <div className="section-kicker">03 — Le cabinet</div>
        <h2>Un cadre pensé<br/><i>pour se sentir bien.</i></h2>
        <p>Une lumière douce, des supports adaptés et le temps nécessaire pour que chaque séance ressemble à la personne qui la vit.</p>
        <div className="mini-info">
          <div><span className="mini-icon"><Stethoscope size={17}/></span><span><strong>Orthophonie</strong><small>Bilan · suivi · guidance</small></span></div>
          <div><span className="mini-icon"><MapPin size={17}/></span><span><strong>Tanger, Maroc</strong><small>Accessible et confidentiel</small></span></div>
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
