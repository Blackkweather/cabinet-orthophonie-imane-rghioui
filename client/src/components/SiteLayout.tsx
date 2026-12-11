import BookingModal from "@/components/BookingModal";
import Brand from "@/components/Brand";
import { useSeo } from "@/hooks/useSeo";
import { useContent } from "@/lib/content";
import { applySeo } from "@shared/content";
import { initMotion, type MotionController } from "@/lib/motion";
import type { PageSeo } from "@shared/seo";
import { LogIn, Menu, X } from "lucide-react";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";

const BookingContext = createContext<() => void>(() => {});
/** Call from any page to open the booking flow. */
export const useBooking = () => useContext(BookingContext);

const NAV = [
  { href: "/approche", label: "Notre approche" },
  { href: "/cabinet", label: "Le cabinet" },
  { href: "/contact", label: "Contact" },
] as const;

export default function SiteLayout({ seo, children }: { seo: PageSeo; children: React.ReactNode }) {
  const content = useContent();
  const edited = useMemo(() => applySeo(seo, content), [seo, content]);
  useSeo(edited);
  const [location, navigate] = useLocation();
  const shellRef = useRef<HTMLDivElement>(null);
  const motion = useRef<MotionController | null>(null);
  const [header, setHeader] = useState({ scrolled: false, light: true });
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Each page starts at the top, with its own choreography.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
    if (!shellRef.current) return;
    const { controller, destroy } = initMotion(shellRef.current, { reduced, onHeader: setHeader });
    motion.current = controller;
    return () => { motion.current = null; destroy(); };
  }, [reduced, location]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  useEffect(() => {
    if (bookingOpen) motion.current?.stop();
    else motion.current?.start();
  }, [bookingOpen]);

  const isHome = location === "/";
  return (
    <BookingContext.Provider value={() => setBookingOpen(true)}>
      <div className="site-shell" ref={shellRef}>
        <a className="skip" href="#contenu">Aller au contenu</a>
        <div className="scroll-progress" aria-hidden="true"></div>
        <header className={`site-header ${header.scrolled ? "header-visible" : ""}`}>
          <Link href="/" aria-label="Accueil"><Brand light={header.light} /></Link>
          <nav className="desktop-nav" aria-label="Navigation principale">
            {NAV.map(n => <Link key={n.href} href={n.href} className={location === n.href ? "active" : ""} aria-current={location === n.href ? "page" : undefined}>{n.label}</Link>)}
          </nav>
          <div className="header-actions">
            <button className="header-cta" onClick={() => setBookingOpen(true)}>Prendre rendez-vous</button>
            <button className="login-link" onClick={() => navigate("/auth")}><LogIn size={15} /> Espace pro</button>
            <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={menuOpen}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </header>
        {menuOpen && (
          <div className="mobile-menu">
            <Link href="/">Accueil</Link>
            {NAV.map(n => <Link key={n.href} href={n.href}>{n.label}</Link>)}
            <button onClick={() => { setMenuOpen(false); setBookingOpen(true); }}>Prendre rendez-vous</button>
            <Link href="/auth">Espace pro</Link>
          </div>
        )}

        <main id="contenu" tabIndex={-1} data-home={isHome || undefined}>{children}</main>

        <footer>
          <Brand />
          <span>© {new Date().getFullYear()} Cabinet d’Orthophonie Imane Rghioui, Tanger</span>
          <div>
            <Link href="/approche">Notre approche</Link>
            <Link href="/troubles/begaiement">Bégaiement</Link>
            <Link href="/troubles/retard-de-langage">Retard de langage</Link>
            <Link href="/troubles/dyslexie">Dyslexie</Link>
            <Link href="/troubles/aphasie">Aphasie</Link>
            <Link href="/troubles/autisme">Autisme</Link>
            <Link href="/cabinet">Le cabinet</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/mentions-legales">Mentions légales</Link>
            <Link href="/confidentialite">Confidentialité</Link>
            <button onClick={() => setReduced(!reduced)}>{reduced ? "Animations désactivées" : "Réduire les animations"}</button>
            <Link href="/auth">Espace professionnel</Link>
          </div>
        </footer>
        {bookingOpen && <BookingModal onClose={() => setBookingOpen(false)} />}
      </div>
    </BookingContext.Provider>
  );
}
