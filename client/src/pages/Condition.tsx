import SiteLayout, { useBooking } from "@/components/SiteLayout";
import { CONDITIONS, findCondition } from "@shared/conditions";
import { pageImage, resolveCondition } from "@shared/content";
import { useContent } from "@/lib/content";
import { PAGES } from "@shared/seo";
import { Check } from "lucide-react";
import { useId, useState } from "react";
import { Link } from "wouter";
import { ContactBand } from "./Home";
import NotFound from "./NotFound";

/** Opens when the pointer rests on it (mouse); a click or tap keeps it open, which also serves touch and keyboard. */
function FaqItem({ q, a }: { q: string; a: string }) {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const id = useId();
  const open = hover || pinned;
  return (
    <div
      className={`faq-item${open ? " open" : ""}`}
      onPointerEnter={e => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <button type="button" className="faq-q" aria-expanded={open} aria-controls={id} onClick={() => setPinned(p => !p)}>
        <span>{q}</span>
        <span className="faq-icon" aria-hidden="true" />
      </button>
      <div className="faq-body" id={id} role="region" aria-label={q}>
        <div><p>{a}</p></div>
      </div>
    </div>
  );
}

export default function Condition({ slug }: { slug: string }) {
  const base = findCondition(slug);
  const book = useBooking();
  const content = useContent();
  if (!base) return <NotFound />;
  const c = resolveCondition(base, content);
  const img = pageImage(content, c.slug);
  const seo = PAGES.find(p => p.path === `/troubles/${c.slug}`)!;
  const others = CONDITIONS.filter(o => o.slug !== c.slug).map(o => resolveCondition(o, content));

  return (
    <SiteLayout seo={seo}>
      <section className="page-hero" style={{ "--hero": `url('${img.url}')`, "--hero-pos": img.pos } as React.CSSProperties}>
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
          {c.faq.map(f => <FaqItem key={f.q} q={f.q} a={f.a} />)}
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
