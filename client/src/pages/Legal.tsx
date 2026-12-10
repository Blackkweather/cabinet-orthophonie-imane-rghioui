import SiteLayout from "@/components/SiteLayout";
import { CABINET } from "@shared/booking";
import { useSiteConfig } from "@/lib/siteConfig";
import { PAGES, SITE } from "@shared/seo";
import { Link } from "wouter";

const seoLegal = PAGES.find(p => p.path === "/mentions-legales")!;
const seoPrivacy = PAGES.find(p => p.path === "/confidentialite")!;

function Shell({ seo, kicker, title, children }: { seo: typeof seoLegal; kicker: string; title: string; children: React.ReactNode }) {
  return (
    <SiteLayout seo={seo}>
      <section className="legal-head"><div className="section-kicker">{kicker}</div><h1>{title}</h1></section>
      <section className="legal-body">{children}</section>
    </SiteLayout>
  );
}

const ContactLine = () => {
  const c = useSiteConfig().contact;
  return (
  <>
    {c.streetAddress && <>{c.streetAddress}<br /></>}
    {c.phone && <>Téléphone : {c.phone}<br /></>}
    {c.email && <>Email : <a href={`mailto:${c.email}`}>{c.email}</a><br /></>}
    {!c.phone && !c.email && <>Par la <Link href="/contact">page de contact</Link>.</>}
  </>
  );
};

export function MentionsLegales() {
  const hoursLines = useSiteConfig().hoursLines;
  return (
    <Shell seo={seoLegal} kicker="Informations légales" title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>{SITE.name}<br />Praticienne : Imane Rghioui, orthophoniste<br />{SITE.city}, Maroc<br /><ContactLine /></p>
      {hoursLines.length > 0 && <><h2>Horaires</h2><p>{hoursLines.map(l => <span key={l}>{l}<br /></span>)}</p></>}
      <h2>Nature des informations</h2>
      <p>Les informations de ce site présentent le cabinet et son fonctionnement. Elles sont données à titre indicatif et ne remplacent ni une consultation, ni un avis médical. En cas d’urgence, contactez les services de santé.</p>
      <h2>Propriété intellectuelle</h2>
      <p>Les textes, images et éléments graphiques du site sont la propriété du cabinet ou utilisés avec autorisation. Toute reproduction sans accord préalable est interdite.</p>
      <h2>Données personnelles</h2>
      <p>L’utilisation de vos données lors d’une prise de rendez-vous est détaillée dans la <Link href="/confidentialite">politique de confidentialité</Link>.</p>
    </Shell>
  );
}

export function Confidentialite() {
  return (
    <Shell seo={seoPrivacy} kicker="Vos données" title="Confidentialité et données personnelles">
      <p>Le cabinet traite vos données avec soin et uniquement pour organiser vos rendez-vous. Voici, simplement, ce qui est collecté et pourquoi.</p>
      <h2>Ce que nous collectons</h2>
      <p>Quand vous réservez en ligne : votre nom, votre numéro de téléphone, le jour et l’heure choisis, le type de rendez-vous et, si vous le souhaitez, votre email, le prénom du patient et un message. Les champs facultatifs peuvent rester vides.</p>
      <h2>Pourquoi</h2>
      <p>Uniquement pour réserver et confirmer le créneau, vous joindre en cas de besoin et préparer la séance. Ces informations ne sont ni vendues, ni utilisées à des fins publicitaires.</p>
      <h2>Qui y a accès</h2>
      <p>La praticienne et le cabinet. Les données sont stockées sur un serveur sécurisé ; le prestataire technique qui héberge le site n’y accède que pour le faire fonctionner.</p>
      <h2>Combien de temps</h2>
      <p>Le temps nécessaire à la gestion de votre rendez-vous et de votre suivi. Vous pouvez demander leur suppression à tout moment, sauf obligation légale de conservation.</p>
      <h2>Vos droits</h2>
      <p>Conformément à la loi marocaine n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, vous disposez d’un droit d’accès, de rectification et d’opposition. Pour l’exercer : <ContactLine /> Vous pouvez aussi annuler un rendez-vous à tout moment depuis la <Link href="/annuler">page d’annulation</Link>.</p>
      {CABINET.cndpNumber && <p>Traitement déclaré à la CNDP sous le n° {CABINET.cndpNumber}.</p>}
      <h2>Cookies et stockage</h2>
      <p>Ce site n’utilise aucun cookie publicitaire ni outil de suivi, et ne stocke rien dans votre navigateur pour vous suivre. Un cookie technique de session est utilisé uniquement dans l’espace réservé au cabinet.</p>
    </Shell>
  );
}
