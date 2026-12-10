import SiteLayout from "@/components/SiteLayout";
import { trpc } from "@/lib/trpc";
import { PRIVATE_PAGES } from "@shared/seo";
import { Check } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

const seo = PRIVATE_PAGES.find(p => p.path === "/annuler")!;

export default function Annuler() {
  const cancel = trpc.booking.cancel.useMutation();
  const [ref, setRef] = useState("");
  const [phone, setPhone] = useState("");
  const submit = (e: React.FormEvent) => { e.preventDefault(); cancel.mutate({ ref, phone }); };

  return (
    <SiteLayout seo={seo}>
      <section className="legal-head"><div className="section-kicker">Rendez-vous</div><h1>Annuler un rendez-vous</h1></section>
      <section className="legal-body">
        {cancel.isSuccess ? (
          <div className="cancel-done"><span className="bk-check"><Check size={22} /></span><h2>Rendez-vous annulé</h2><p>Le créneau a été libéré. Vous pouvez en réserver un autre à tout moment.</p><Link className="button button-dark" href="/contact">Reprendre rendez-vous</Link></div>
        ) : (
          <form className="bk-form cancel-form" onSubmit={submit}>
            <p>Saisissez la référence reçue à la confirmation (par exemple IR-8JRQNH) et le numéro de téléphone utilisé pour réserver.</p>
            <label>Référence<input required value={ref} onChange={e => setRef(e.target.value)} autoComplete="off" placeholder="IR-XXXXXX" /></label>
            <label>Téléphone<input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" /></label>
            {cancel.error && <p className="bk-error" role="alert">{cancel.error.message}</p>}
            <button className="button button-dark" type="submit" disabled={cancel.isPending}>{cancel.isPending ? "Annulation…" : "Annuler le rendez-vous"}</button>
          </form>
        )}
      </section>
    </SiteLayout>
  );
}
