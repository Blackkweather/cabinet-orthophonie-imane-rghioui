import SiteLayout from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { Activity, HeartHandshake, Sparkles } from "lucide-react";
import { ContactBand } from "./Home";

const seo = PAGES[1];

const STEPS = [
  { n: "01", title: "Un bilan pour comprendre", text: "Un premier temps d’évaluation, au rythme de la personne, pour comprendre comment elle communique, ce qui fonctionne déjà et ce qui demande du soutien." },
  { n: "02", title: "Des objectifs que l’on partage", text: "Les objectifs sont posés avec vous, en termes concrets et mesurables. Chacun sait où l’on va et pourquoi." },
  { n: "03", title: "Des séances, et des outils pour la maison", text: "Les séances s’appuient sur le jeu, la parole et des supports adaptés. Des exercices courts et simples prolongent le travail au quotidien." },
];

export default function Approche() {
  return (
    <SiteLayout seo={seo}>
      <section className="page-hero" style={{ "--hero": "url('/assets/hero-approche.webp')" } as React.CSSProperties}>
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
            <p>Le cabinet accompagne les enfants, les adolescents et les adultes, ainsi que leurs proches, autour du langage, de la parole et de la communication.</p>
            <p>Il n’y a pas de parcours type : le suivi se construit avec chaque personne, avec des objectifs concrets et des outils simples à réutiliser au quotidien.</p>
          </div>
        </div>
        <ol className="steps">
          {STEPS.map(s => <li key={s.n}><span>{s.n}</span><h3>{s.title}</h3><p>{s.text}</p></li>)}
        </ol>
        <div className="principles">
          <div><HeartHandshake size={22}/><strong>Relation</strong><span>Créer un espace de confiance.</span></div>
          <div><Sparkles size={22}/><strong>Clarté</strong><span>Des étapes visibles et partagées.</span></div>
          <div><Activity size={22}/><strong>Élan</strong><span>Valoriser chaque progrès.</span></div>
        </div>
      </section>
      <ContactBand />
    </SiteLayout>
  );
}
