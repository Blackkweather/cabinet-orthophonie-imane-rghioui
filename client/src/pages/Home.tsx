import SiteLayout, { useBooking } from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { CABINET } from "@shared/booking";
import { CONDITIONS } from "@shared/conditions";
import { ClipboardCheck, MapPin, Route, Stethoscope, Users } from "lucide-react";
import Rich from "@/components/Rich";
import { useContent, useT } from "@/lib/content";
import { resolveCondition } from "@shared/content";
import { Link } from "wouter";

const seo = PAGES[0];

function HomeContent() {
  const book = useBooking();
  const t = useT();
  const content = useContent();
  return <>
    <div className="parallax-stage" aria-hidden="true">
      <div className="parallax-scene"></div>
      <div className="parallax-mid"><div className="arch-shape"></div><div className="plant-shape"></div></div>
      <div className="parallax-near"><div className="near-arch"></div><div className="near-leaf leaf-a"></div><div className="near-leaf leaf-b"></div></div>
      <div className="hero-wash"></div>
    </div>
    <section className="hero-section" id="accueil">
      <div className="hero-copy">
        <div className="eyebrow light"><span className="eyebrow-dot"></span> {t("home.hero.eyebrow")}</div>
        <h1><Rich text={t("home.hero.title")} /></h1>
        <p>{t("home.hero.lead")}</p>
        <div className="hero-actions"><button className="button button-coral" onClick={book}>Prendre rendez-vous</button><Link className="text-button light-text" href="/approche">Découvrir l’approche</Link></div>
      </div>
      <div className="hero-note"><span>01</span><div><strong><Rich text={t("home.hero.note.title")} /></strong><small>{t("home.hero.note.sub")}</small></div></div>
      <div className="scroll-cue"><span></span> Faites défiler pour explorer</div>
    </section>
    <section className="story-section light-section" id="approche">
      <div className="section-kicker">02 — L’approche</div>
      <div className="story-grid">
        <div><h2><Rich text={t("home.approach.title")} /></h2></div>
        <div className="story-text">
          <p>{t("home.approach.p1")}</p>
          <p>{t("home.approach.p2")}</p>
          <Link className="button button-dark" href="/approche">Notre façon de travailler</Link>
        </div>
      </div>
      <div className="principles">
        <div><ClipboardCheck size={22}/><strong>{t("home.pr1.title")}</strong><span>{t("home.pr1.text")}</span></div>
        <div><Route size={22}/><strong>{t("home.pr2.title")}</strong><span>{t("home.pr2.text")}</span></div>
        <div><Users size={22}/><strong>{t("home.pr3.title")}</strong><span>{t("home.pr3.text")}</span></div>
      </div>
    </section>
    <section className="story-section light-section conditions-home" id="troubles">
      <div className="section-kicker">Ce que nous accompagnons</div>
      <h2><Rich text={t("home.conditions.title")} /></h2>
      <div className="cond-cards">
        {CONDITIONS.map(base => resolveCondition(base, content)).map(c => <Link key={c.slug} className="cond-card" href={`/troubles/${c.slug}`}><strong>{c.name}</strong><span>{c.lead}</span></Link>)}
      </div>
    </section>
    <section className="cabinet-section" id="cabinet">
      <div className="cabinet-image" role="img" aria-label="Illustration d’une terrasse de Tanger face à la mer"><div className="image-card"><div className="image-card-label">Le cabinet</div><strong>À Tanger,<br/>quartier Nasr.</strong><span>Beni Makada</span></div></div>
      <div className="cabinet-copy">
        <div className="section-kicker">03 — Le cabinet</div>
        <h2><Rich text={t("home.cabinet.title")} /></h2>
        <p>{t("home.cabinet.text")}</p>
        <div className="mini-info">
          <div><span className="mini-icon"><Stethoscope size={17}/></span><span><strong>Orthophonie</strong><small>Bilan, suivi, guidance</small></span></div>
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
  const t = useT();
  return (
    <section className="contact-section" id="contact">
      <div className="contact-card">
        <div>
          <div className="section-kicker">04 — Le prochain pas</div>
          <h2><Rich text={t("home.contact.title")} /></h2>
          <p>{t("home.contact.text")}</p>
        </div>
        <button className="button button-coral" onClick={book}>Parler au cabinet</button>
      </div>
    </section>
  );
}

export default function Home() {
  return <SiteLayout seo={seo}><HomeContent /></SiteLayout>;
}
