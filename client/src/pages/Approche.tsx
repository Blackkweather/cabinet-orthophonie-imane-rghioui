import SiteLayout from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { Activity, HeartHandshake, Sparkles } from "lucide-react";
import { ContactBand } from "./Home";

const seo = PAGES[1];

const STEPS = [
  { n: "01", title: "Un diagnostic précis et complet", text: "Des batteries d’évaluation modernes pour déterminer l’origine du trouble, qu’il s’agisse de fluidité (bégaiement, bredouillement) ou de langage oral et écrit." },
  { n: "02", title: "Un plan de rééducation individualisé", text: "Chaque cas est unique. Le programme est adapté à chaque enfant ou adulte, en tenant compte des aspects psychologiques et sociaux, pas seulement de la parole." },
  { n: "03", title: "Un accompagnement de la famille", text: "Le cabinet ne suit pas seulement le patient : il guide aussi les parents et leur donne les outils pour soutenir le développement de leur enfant à la maison." },
];

export default function Approche() {
  return (
    <SiteLayout seo={seo}>
      <section className="page-hero" style={{ "--hero": "url('/assets/photo-approche.webp')", "--hero-pos": "70% 35%" } as React.CSSProperties}>
        <div className="page-hero-copy">
          <div className="eyebrow light"><span className="eyebrow-dot"></span> Notre approche</div>
          <h1>Écouter avant<br/><i>d’accompagner.</i></h1>
          <p>Chaque suivi commence par une écoute attentive de l’enfant, de l’adolescent ou de l’adulte — et de son entourage.</p>
        </div>
      </section>
      <section className="story-section light-section">
        <div className="section-kicker">Pour qui</div>
        <div className="story-grid">
          <div><h2>Un suivi<br/><i>sur mesure.</i></h2></div>
          <div className="story-text">
            <p>Le cabinet accompagne les troubles de la voix, de la parole, du langage et de la communication, chez l’enfant comme chez l’adulte, selon les protocoles scientifiques et les normes internationales.</p>
            <p>Il n’y a pas de parcours type : le suivi se construit avec chaque personne et son entourage.</p>
          </div>
        </div>
        <ol className="steps">
          {STEPS.map(s => <li key={s.n}><span>{s.n}</span><h3>{s.title}</h3><p>{s.text}</p></li>)}
        </ol>
        <div className="principles">
          <div><HeartHandshake size={22}/><strong>Confiance</strong><span>Parler librement, sans jugement.</span></div>
          <div><Sparkles size={22}/><strong>Rigueur</strong><span>Des évaluations et méthodes reconnues.</span></div>
          <div><Activity size={22}/><strong>Progrès</strong><span>Valoriser chaque avancée.</span></div>
        </div>
      </section>
      <ContactBand />
    </SiteLayout>
  );
}
