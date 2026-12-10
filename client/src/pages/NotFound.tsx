import SiteLayout from "@/components/SiteLayout";
import { NOT_FOUND_PAGE } from "@shared/seo";
import { Link } from "wouter";

/** The server answers unknown URLs with a real HTTP 404; this is what the visitor sees. */
export default function NotFound() {
  return (
    <SiteLayout seo={NOT_FOUND_PAGE}>
      <section className="not-found">
        <div className="section-kicker">Erreur 404</div>
        <h1>Cette page<br /><i>n’existe pas.</i></h1>
        <p>Le lien est peut-être ancien, ou l’adresse contient une faute. Revenez à l’accueil ou prenez rendez-vous.</p>
        <div className="nf-actions"><Link className="button button-dark" href="/">Retour à l’accueil</Link><Link className="button button-coral" href="/contact">Prendre rendez-vous</Link></div>
      </section>
    </SiteLayout>
  );
}
