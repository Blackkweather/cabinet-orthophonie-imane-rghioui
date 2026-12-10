import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export type MotionController = {
  stop: () => void;
  start: () => void;
  scrollTo: (target: string | number) => void;
};

type Options = {
  /** Skip every decorative animation (user setting or prefers-reduced-motion). */
  reduced: boolean;
  /** Called only when header state changes, not on every scroll frame. */
  onHeader: (state: { scrolled: boolean; light: boolean }) => void;
};

/**
 * Split an element's text into masked words, keeping <br> and <i> intact, so each
 * word can rise out of its own clipping box. Returns the inner word nodes and a restore fn.
 */
function splitWords(el: HTMLElement) {
  const original = el.innerHTML;
  const inner: HTMLElement[] = [];

  const walk = (node: Node) => {
    Array.from(node.childNodes).forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = (child.textContent ?? "").split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(" "));
          const mask = document.createElement("span");
          mask.className = "mw";
          const word = document.createElement("span");
          word.className = "mw-i";
          word.textContent = part;
          mask.appendChild(word);
          frag.appendChild(mask);
          inner.push(word);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && (child as Element).tagName !== "BR") {
        walk(child);
      }
    });
  };
  walk(el);
  return { words: inner, restore: () => { el.innerHTML = original; } };
}

export function initMotion(root: HTMLElement, { reduced, onHeader }: Options): { controller: MotionController; destroy: () => void } {
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel);
  const qa = <T extends HTMLElement>(sel: string) => Array.from(root.querySelectorAll<T>(sel));

  const scene = q(".parallax-scene");
  const mid = q(".parallax-mid");
  const near = q(".parallax-near");
  const bar = q(".scroll-progress");

  const restores: Array<() => void> = [];
  let lenis: Lenis | null = null;
  let tick: ((time: number) => void) | null = null;
  let header = { scrolled: false, light: true };

  // ── Smooth scroll (native scroll position is kept, so ScrollTrigger and anchors keep working)
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    tick = (time: number) => lenis!.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  }

  const ctx = gsap.context(() => {
    // ── Page-wide progress: background layers, progress bar, header state. Direct DOM writes, no React renders.
    const apply = (p: number) => {
        if (scene) scene.style.transform = `translate3d(0, ${p * -3}%, 0) scale(${1.06 + p * 0.08})`;
        if (mid) mid.style.transform = `translate3d(${p * 2}%, ${p * -10}%, 0) scale(${1 + p * 0.22})`;
        if (near) near.style.transform = `translate3d(${p * 4}%, ${p * -16}%, 0) scale(${1 + p * 0.42})`;
        if (bar) bar.style.transform = `scaleX(${p})`;
        const y = window.scrollY;
        // Pages without a dark hero (legal, cancel, 404) keep the cream header from the start.
        const hasHero = !!root.querySelector(".hero-section, .page-hero");
        const next = { scrolled: y > 40 || !hasHero, light: hasHero && y <= 40 };
        if (next.scrolled !== header.scrolled || next.light !== header.light) {
          header = next;
          onHeader(next);
        }
    };
    const max = document.documentElement.scrollHeight - window.innerHeight;
    apply(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: self => apply(self.progress) });

    if (reduced) return;

    // ── Hero intro: words rise out of masks, then the rest settles in.
    const h1 = q(".hero-copy h1") ?? q(".page-hero h1");
    const intro = gsap.timeline({ defaults: { ease: "power3.out" }, delay: 0.15 });
    if (h1) {
      const { words, restore } = splitWords(h1);
      restores.push(restore);
      gsap.set(words, { yPercent: 110 });
      intro.to(words, { yPercent: 0, duration: 1.1, stagger: 0.09 }, 0.1);
    }
    const intro_ = (sel: string, vars: gsap.TweenVars, at: number) => {
      if (q(sel)) intro.from(sel, vars, at);
    };
    intro_(".hero-copy .eyebrow, .page-hero .eyebrow", { autoAlpha: 0, y: 14, duration: 0.8 }, 0);
    intro_(".hero-copy > p, .page-hero-copy > p", { autoAlpha: 0, y: 22, duration: 0.9 }, 0.55);
    intro_(".hero-actions > *", { autoAlpha: 0, y: 22, duration: 0.8, stagger: 0.1 }, 0.7);
    intro_(".hero-note", { autoAlpha: 0, x: 24, duration: 1 }, 0.9);
    intro_(".scroll-cue", { autoAlpha: 0, duration: 1 }, 1.2);

    // ── Home hero drifts away as you leave it.
    if (q(".hero-section")) {
      gsap.to([".hero-copy", ".hero-note"], {
        yPercent: -14, autoAlpha: 0, ease: "none",
        scrollTrigger: { trigger: ".hero-section", start: "top top", end: "bottom 35%", scrub: true },
      });
      gsap.to(".scroll-cue", {
        autoAlpha: 0, ease: "none",
        scrollTrigger: { trigger: ".hero-section", start: "top top", end: "20% top", scrub: true },
      });
    }
    // ── Sub-page header photo moves slower than the page.
    if (q(".page-hero")) {
      gsap.to(".page-hero", {
        backgroundPositionY: "70%", ease: "none",
        scrollTrigger: { trigger: ".page-hero", start: "top top", end: "bottom top", scrub: true },
      });
    }

    // ── Headlines: word masks on enter.
    ["story-section h2", "cabinet-copy h2", "contact-card h2"].forEach(sel => {
      const el = q(`.${sel}`);
      if (!el) return;
      const { words, restore } = splitWords(el);
      restores.push(restore);
      gsap.set(words, { yPercent: 110 });
      gsap.to(words, {
        yPercent: 0, duration: 1.05, ease: "power3.out", stagger: 0.07,
        scrollTrigger: { trigger: el, start: "top 85%", once: true },
      });
    });

    // ── Fade-up groups.
    const groups: Array<[string, string]> = [
      [".story-section .section-kicker", ".story-section .section-kicker"],
      [".steps", ".steps > li"],
      [".cabinet-link", ".cabinet-link"],
      [".story-text", ".story-text > *"],
      [".principles", ".principles > div"],
      [".cabinet-copy", ".cabinet-copy .section-kicker, .cabinet-copy > p"],
      [".mini-info", ".mini-info > div"],
      [".contact-card", ".contact-card .section-kicker, .contact-card p, .contact-card > .button"],
    ];
    groups.forEach(([trigger, targets]) => {
      const t = q(trigger);
      if (!t) return;
      gsap.from(qa(targets).length ? qa(targets) : [], {
        autoAlpha: 0, y: 34, duration: 0.95, ease: "power3.out", stagger: 0.12,
        scrollTrigger: { trigger: t, start: "top 85%", once: true },
      });
    });

    // ── Principles rule draws itself.
    if (q(".principles")) {
      gsap.from(".principles", {
        "--rule": 0, duration: 1.2, ease: "power2.out",
        scrollTrigger: { trigger: ".principles", start: "top 90%", once: true },
      });
    }

    // ── Cabinet image opens up and the card slides in.
    const img = q(".cabinet-image");
    if (img) {
      gsap.fromTo(img,
        { clipPath: "inset(9% 9% 9% 9%)", scale: 1.08 },
        {
          clipPath: "inset(0% 0% 0% 0%)", scale: 1, ease: "none",
          scrollTrigger: { trigger: img, start: "top 92%", end: "top 25%", scrub: 0.6 },
        });
      gsap.from(".image-card", {
        autoAlpha: 0, y: 60, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: img, start: "top 55%", once: true },
      });
    }

    // ── Magnetic buttons (fine pointers only).
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      qa(".hero-actions .button, .story-text .button, .contact-card .button, .cabinet-link").forEach(btn => {
        const prev = btn.style.transition;
        btn.style.transition = "box-shadow .2s, background .2s";
        const xTo = gsap.quickTo(btn, "x", { duration: 0.6, ease: "elastic.out(1, 0.5)" });
        const yTo = gsap.quickTo(btn, "y", { duration: 0.6, ease: "elastic.out(1, 0.5)" });
        const move = (e: PointerEvent) => {
          const r = btn.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.28);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
        };
        const leave = () => { xTo(0); yTo(0); };
        btn.addEventListener("pointermove", move);
        btn.addEventListener("pointerleave", leave);
        restores.push(() => {
          btn.removeEventListener("pointermove", move);
          btn.removeEventListener("pointerleave", leave);
          btn.style.transition = prev;
        });
      });
    }
  }, root);

  // Layout shifts (fonts, images) move trigger points; recompute once everything is in.
  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener("load", refresh);

  return {
    controller: {
      stop: () => lenis?.stop(),
      start: () => lenis?.start(),
      scrollTo: target => {
        if (lenis) lenis.scrollTo(target, { duration: 1.4, easing: t => 1 - Math.pow(1 - t, 4) });
        else (typeof target === "string" ? document.querySelector(target) : null)?.scrollIntoView({ behavior: "smooth" });
      },
    },
    destroy: () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
      restores.forEach(r => r());
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      // Leave transforms the parallax wrote; the next init rewrites them immediately.
    },
  };
}
