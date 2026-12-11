import SiteLayout from "@/components/SiteLayout";
import { PAGES } from "@shared/seo";
import { Activity, HeartHandshake, Sparkles } from "lucide-react";
import Rich from "@/components/Rich";
import { useContent, useT } from "@/lib/content";
import { pageImage } from "@shared/content";
import { ContactBand } from "./Home";

const seo = PAGES[1];

export default function Approche() {
  const t = useT();
  const img = pageImage(useContent(), "approche");
  const steps = [1, 2, 3].map(n => ({ n: `0${n}`, title: t(`approche.step${n}.title`), text: t(`approche.step${n}.text`) }));
  return (
    <SiteLayout seo={seo}>
      <section className="page-hero" style={{ "--hero": `url('${img.url}')`, "--hero-pos": img.pos } as React.CSSProperties}>
        <div className="page-hero-copy">
          <div className="eyebrow light"><span className="eyebrow-dot"></span> Notre approche</div>
          <h1><Rich text={t("approche.hero.title")} /></h1>
          <p>{t("approche.hero.lead")}</p>
        </div>
      </section>
      <section className="story-section light-section">
        <div className="section-kicker">Pour qui</div>
        <div className="story-grid">
          <div><h2><Rich text={t("approche.who.title")} /></h2></div>
          <div className="story-text">
            <p>{t("approche.who.p1")}</p>
            <p>{t("approche.who.p2")}</p>
          </div>
        </div>
        <ol className="steps">
          {steps.map(s => <li key={s.n}><span>{s.n}</span><h3>{s.title}</h3><p>{s.text}</p></li>)}
        </ol>
        <div className="principles">
          <div><HeartHandshake size={22}/><strong>{t("approche.pr1.title")}</strong><span>{t("approche.pr1.text")}</span></div>
          <div><Sparkles size={22}/><strong>{t("approche.pr2.title")}</strong><span>{t("approche.pr2.text")}</span></div>
          <div><Activity size={22}/><strong>{t("approche.pr3.title")}</strong><span>{t("approche.pr3.text")}</span></div>
        </div>
      </section>
      <ContactBand />
    </SiteLayout>
  );
}
