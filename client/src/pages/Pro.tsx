import Brand from "@/components/Brand";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useSeo } from "@/hooks/useSeo";
import { PRIVATE_PAGES } from "@shared/seo";
import { Suspense, lazy, useState } from "react";
import { useLocation } from "wouter";
import { ShieldCheck } from "lucide-react";

// The dashboard is only for the owner, so visitors never download it.
const ProDashboard = lazy(() => import("./ProDashboard"));

function AuthScreen({ onBack }: { onBack: () => void }) {
  const utils = trpc.useUtils();
  const login = trpc.auth.login.useMutation({ onSuccess: () => utils.auth.me.invalidate() });
  const [form, setForm] = useState({ email: "", password: "" });
  const submit = (e: React.FormEvent) => { e.preventDefault(); login.mutate(form); };
  return <div className="auth-shell"><div className="auth-aside"><Brand light/><div><span className="section-kicker">Espace professionnel</span><h1>Un cabinet<br/><i>bien accompagné.</i></h1><p>Retrouvez vos patients, vos prescriptions et votre agenda dans un espace simple et confidentiel.</p></div><small>Cabinet d’Orthophonie Imane Rghioui · Tanger</small></div><div className="auth-panel"><button className="back-link" onClick={onBack}>← Retour au site</button><div className="auth-card"><div className="auth-symbol"><ShieldCheck size={20}/></div><span className="section-kicker">Connexion sécurisée</span><h2>Bon retour, Imane.</h2><p>Accès réservé à la praticienne.</p>
    <form className="auth-form" onSubmit={submit}>
      <label>Email<input type="email" autoComplete="username" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/></label>
      <label>Mot de passe<input type="password" autoComplete="current-password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/></label>
      {login.error && <p className="bk-error" role="alert">{login.error.message}</p>}
      <button className="button button-dark full" type="submit" disabled={login.isPending}>{login.isPending ? "Connexion…" : "Se connecter"}</button>
    </form>
    <div className="auth-footer"><span><ShieldCheck size={14}/> Données protégées</span><span>Accès réservé au cabinet</span></div></div></div></div>;
}


/** The professional area: login, then the dashboard. Never indexed. */
export default function Pro() {
  useSeo(PRIVATE_PAGES[0]);
  const [, navigate] = useLocation();
  const { isAuthenticated, loading } = useAuth();
  const back = () => navigate("/");
  if (loading) return <div className="pro-loading" role="status">Chargement…</div>;
  if (!isAuthenticated) return <AuthScreen onBack={back} />;
  return <Suspense fallback={<div className="pro-loading" role="status">Chargement…</div>}><ProDashboard onBack={back} /></Suspense>;
}
