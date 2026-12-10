import SiteLayout, { useBooking } from "@/components/SiteLayout";
import { CONDITIONS, findCondition } from "@shared/conditions";
import { PAGES } from "@shared/seo";
import { Check } from "lucide-react";
import { Link } from "wouter";
import { ContactBand } from "./Home";
import NotFound from "./NotFound";

const HEROES = ["approche", "cabinet", "contact"];

export default function Condition({ slug }: { slug: string }) {
  const c = findCondition(slug);
  const book = useBooking();
  if (!c) return <NotFound />;
  const seo = PAGES.find(p => p.path === `/troubles/${c.slug}`)!;
  const hero = HEROES[CONDITIONS.indexOf(c) % HEROES.length];
  const others = CONDITIONS.filter(o => o.slug !== c.slug);

  return (
    <SiteLayout seo={seo}>
      <section className="page-hero" style={{ "--hero": `url('/assets/hero-${hero}.webp')` } as React.CSSProperties}>
        <div className="page-hero-copy">
          <div className="eyebrow light"><span className="eyebrow-dot"></span> {c.name}</div>
          <h1>{c.h1[0]}<br /><i>{c.h1[1]}</i></h1>
          <p>{c.lead}</p>
        </div>
      </section>
      <section className="story-section light-section condition">
        <div className="section-kicker">Comprendre</div>
        <div className="story-grid">
          <div><h2>De quoi<br /><i>parle-t-on ?</i></h2></div>
          <div className="story-text">
            {c.intro.map(p => <p key={p}>{p}</p>)}
            <button className="button button-dark" onClick={book}>Prendre rendez-vous</button>
          </div>
        </div>
        <div className="cond-grid">
          <div>
            <h3>Quand en parler</h3>
            <ul className="tick-list">{c.signs.map(s => <li key={s}><Check size={15} />{s}</li>)}</ul>
            {c.signsNote && <p className="cond-note">{c.signsNote}</p>}
          </div>
          <div>
            <h3>Comment nous travaillons</h3>
            <ol className="how-list">{c.how.map(h => <li key={h}>{h}</li>)}</ol>
          </div>
        </div>
        <div className="faq">
          <h3>Questions fréquentes</h3>
          {c.faq.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
        <p className="cond-disclaimer">Ces informations sont générales et ne remplacent pas un bilan. Seule une évaluation par l’orthophoniste permet de poser un avis adapté à chaque personne.</p>
        <div className="cond-more">
          <span className="section-kicker">Autres accompagnements</span>
          <div>{others.map(o => <Link key={o.slug} href={`/troubles/${o.slug}`}>{o.name}</Link>)}</div>
        </div>
      </section>
      <ContactBand />
    </SiteLayout>
  );
}
