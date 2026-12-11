/**
 * Editable site content.
 *
 * The cabinet can change page texts, photos and Google titles from the dashboard. Everything it
 * changes is stored as a small set of *overrides*; anything it has not touched keeps the
 * default wording below, so the site is complete even with an empty database.
 *
 * Headings use a tiny markup: a line break starts a new line, and *words between stars* are set in italics.
 */
import { z } from "zod";
import { CONDITIONS, type Condition } from "./conditions";
import { PAGES, type PageSeo } from "./seo";

export type TextKind = "line" | "heading" | "text";
export type TextSlot = { key: string; label: string; kind: TextKind; default: string };
export type TextGroup = { id: "home" | "approche" | "cabinet" | "contact"; label: string; path: string; slots: TextSlot[] };

const s = (key: string, label: string, kind: TextKind, def: string): TextSlot => ({ key, label, kind, default: def });

export const TEXT_GROUPS: TextGroup[] = [
  {
    id: "home", label: "Accueil", path: "/",
    slots: [
      s("home.hero.eyebrow", "Petite ligne au-dessus du titre", "line", "Cabinet d’orthophonie, Tanger"),
      s("home.hero.title", "Grand titre", "heading", "Redonner\n*du sens*\nà chaque mot."),
      s("home.hero.lead", "Texte sous le titre", "text", "Une parole confiante, une communication fluide, une vie meilleure : bilan et rééducation de la voix, de la parole et du langage, pour les enfants, les adolescents et les adultes."),
      s("home.hero.note.title", "Phrase d’accroche (encadré)", "heading", "Chaque voix\na son rythme."),
      s("home.hero.note.sub", "Sous-phrase de l’encadré", "line", "Faire un pas, puis un autre."),
      s("home.approach.title", "Section « L’approche » : titre", "heading", "Écouter avant\n*d’accompagner.*"),
      s("home.approach.p1", "Section « L’approche » : paragraphe 1", "text", "Nous croyons que pouvoir s’exprimer est la clé de l’inclusion sociale. Chaque prise en charge s’appuie sur les protocoles scientifiques les plus récents et sur une évaluation précise de l’origine du trouble."),
      s("home.approach.p2", "Section « L’approche » : paragraphe 2", "text", "Un suivi se construit avec la personne et avec ses proches : les parents sont guidés pour soutenir l’enfant à la maison."),
      s("home.pr1.title", "Point fort 1 : titre", "line", "Un bilan précis"),
      s("home.pr1.text", "Point fort 1 : texte", "line", "Des batteries d’évaluation modernes."),
      s("home.pr2.title", "Point fort 2 : titre", "line", "Un plan sur mesure"),
      s("home.pr2.text", "Point fort 2 : texte", "line", "Un programme propre à chaque cas."),
      s("home.pr3.title", "Point fort 3 : titre", "line", "Les parents guidés"),
      s("home.pr3.text", "Point fort 3 : texte", "line", "Des outils pour continuer à la maison."),
      s("home.conditions.title", "Section « Ce que nous accompagnons » : titre", "heading", "Chaque trouble,\n*sa propre réponse.*"),
      s("home.cabinet.title", "Section « Le cabinet » : titre", "heading", "Un cabinet\n*près de chez vous.*"),
      s("home.cabinet.text", "Section « Le cabinet » : texte", "text", "Le cabinet d’Imane Rghioui vous accueille au quartier Nasr, à Tanger, sur rendez-vous : bilan, rééducation individualisée et guidance parentale."),
      s("home.contact.title", "Bandeau de fin de page : titre", "heading", "On commence\n*quand vous êtes prêt.*"),
      s("home.contact.text", "Bandeau de fin de page : texte", "text", "Un premier échange suffit pour comprendre votre besoin et choisir la meilleure façon d’avancer."),
    ],
  },
  {
    id: "approche", label: "Notre approche", path: "/approche",
    slots: [
      s("approche.hero.title", "Titre de la page", "heading", "Écouter avant\n*d’accompagner.*"),
      s("approche.hero.lead", "Texte sous le titre", "text", "Chaque suivi commence par une écoute attentive de l’enfant, de l’adolescent ou de l’adulte — et de son entourage."),
      s("approche.who.title", "Section « Pour qui » : titre", "heading", "Un suivi\n*sur mesure.*"),
      s("approche.who.p1", "Section « Pour qui » : paragraphe 1", "text", "Le cabinet accompagne les troubles de la voix, de la parole, du langage et de la communication, chez l’enfant comme chez l’adulte, selon les protocoles scientifiques et les normes internationales."),
      s("approche.who.p2", "Section « Pour qui » : paragraphe 2", "text", "Il n’y a pas de parcours type : le suivi se construit avec chaque personne et son entourage."),
      s("approche.step1.title", "Étape 1 : titre", "line", "Un diagnostic précis et complet"),
      s("approche.step1.text", "Étape 1 : texte", "text", "Des batteries d’évaluation modernes pour déterminer l’origine du trouble, qu’il s’agisse de fluidité (bégaiement, bredouillement) ou de langage oral et écrit."),
      s("approche.step2.title", "Étape 2 : titre", "line", "Un plan de rééducation individualisé"),
      s("approche.step2.text", "Étape 2 : texte", "text", "Chaque cas est unique. Le programme est adapté à chaque enfant ou adulte, en tenant compte des aspects psychologiques et sociaux, pas seulement de la parole."),
      s("approche.step3.title", "Étape 3 : titre", "line", "Un accompagnement de la famille"),
      s("approche.step3.text", "Étape 3 : texte", "text", "Le cabinet ne suit pas seulement le patient : il guide aussi les parents et leur donne les outils pour soutenir le développement de leur enfant à la maison."),
      s("approche.pr1.title", "Valeur 1 : titre", "line", "Confiance"),
      s("approche.pr1.text", "Valeur 1 : texte", "line", "Parler librement, sans jugement."),
      s("approche.pr2.title", "Valeur 2 : titre", "line", "Rigueur"),
      s("approche.pr2.text", "Valeur 2 : texte", "line", "Des évaluations et méthodes reconnues."),
      s("approche.pr3.title", "Valeur 3 : titre", "line", "Progrès"),
      s("approche.pr3.text", "Valeur 3 : texte", "line", "Valoriser chaque avancée."),
    ],
  },
  {
    id: "cabinet", label: "Le cabinet", path: "/cabinet",
    slots: [
      s("cabinet.hero.title", "Titre de la page", "heading", "Le cabinet\n*d’Imane Rghioui.*"),
      s("cabinet.hero.lead", "Texte sous le titre", "text", "Un cabinet d’orthophonie au quartier Nasr, à Tanger : voix, parole, langage et communication, de l’enfance à l’âge adulte."),
      s("cabinet.info.title", "Section « Informations pratiques » : titre", "heading", "Venir\n*au cabinet.*"),
      s("cabinet.info.text", "Section « Informations pratiques » : texte", "text", "Le cabinet reçoit sur rendez-vous. Vous pouvez réserver en ligne, par téléphone ou par WhatsApp."),
    ],
  },
  {
    id: "contact", label: "Contact", path: "/contact",
    slots: [
      s("contact.hero.title", "Titre de la page", "heading", "On commence\n*quand vous êtes prêt.*"),
      s("contact.hero.lead", "Texte sous le titre", "text", "Un premier échange suffit pour comprendre votre besoin et choisir la meilleure façon d’avancer."),
      s("contact.how.title", "Section « Réserver » : titre", "heading", "Trois façons\n*de commencer.*"),
      s("contact.how.text", "Section « Réserver » : texte", "text", "Choisissez le type de rendez-vous, un jour et une heure : la réservation est confirmée immédiatement, et vous pouvez l’annuler à tout moment avec votre référence."),
    ],
  },
];

export const TEXT_SLOTS: TextSlot[] = TEXT_GROUPS.flatMap(g => g.slots);
export const DEFAULT_TEXTS: Record<string, string> = Object.fromEntries(TEXT_SLOTS.map(x => [x.key, x.default]));

// ── photos ──────────────────────────────────────────────────────────────────

export type ImageRef = { src: string; pos?: string };
export type PageImageDef = { key: string; label: string; path: string; src: string; pos: string };

/** Header photo of every page that has one, with its built-in file and framing. */
export const PAGE_IMAGES: PageImageDef[] = [
  { key: "approche", label: "Notre approche", path: "/approche", src: "/assets/photo-approche.webp", pos: "70% 35%" },
  { key: "cabinet", label: "Le cabinet", path: "/cabinet", src: "/assets/hero-cabinet.webp", pos: "50% 50%" },
  { key: "contact", label: "Contact", path: "/contact", src: "/assets/photo-contact.webp", pos: "50% 50%" },
  ...CONDITIONS.map(c => ({ key: c.slug, label: c.name, path: `/troubles/${c.slug}`, src: `/assets/photo-${c.photo.name}.webp`, pos: c.photo.pos })),
];

// ── content shape and validation ────────────────────────────────────────────

export type ConditionEdit = Partial<{
  name: string;
  h1: [string, string];
  lead: string;
  intro: string[];
  signs: string[];
  signsNote: string;
  how: string[];
  faq: Array<{ q: string; a: string }>;
}>;
export type SeoEdit = { title?: string; description?: string };
export type SiteContent = {
  texts: Record<string, string>;
  images: Record<string, ImageRef>;
  conditions: Record<string, ConditionEdit>;
  seo: Record<string, SeoEdit>;
};

export const EMPTY_CONTENT: SiteContent = { texts: {}, images: {}, conditions: {}, seo: {} };

export const LIMITS = { title: 90, description: 200, text: 1500, line: 200, para: 2000, faqQ: 200, faqA: 1500 } as const;

const clean = (max: number) => z.string().trim().max(max);
const lines = (max: number, items: number, itemMax: number) => z.array(clean(itemMax)).max(items).transform(a => a.filter(Boolean)).pipe(z.array(z.string()).max(max));

const slotKeys = new Set(TEXT_SLOTS.map(x => x.key));
const imageKeys = new Set(PAGE_IMAGES.map(x => x.key));
const conditionSlugs = new Set(CONDITIONS.map(c => c.slug));
const pagePaths = new Set(PAGES.map(p => p.path));

const imageRef = z.object({
  // An uploaded photo, or one of the built-in files (when only the framing was changed).
  src: z.string().regex(/^(\/media\/\d{1,9}|\/assets\/[a-z0-9-]{1,60}\.webp)$/, "Photo invalide"),
  pos: z.string().regex(/^\d{1,3}% \d{1,3}%$/, "Cadrage invalide").optional(),
});

const conditionEdit = z.object({
  name: clean(60).optional(),
  h1: z.tuple([clean(60), clean(60)]).optional(),
  lead: clean(LIMITS.text).optional(),
  intro: lines(8, 8, LIMITS.para).optional(),
  signs: lines(12, 12, LIMITS.line).optional(),
  signsNote: clean(LIMITS.text).optional(),
  how: lines(8, 8, LIMITS.para).optional(),
  faq: z.array(z.object({ q: clean(LIMITS.faqQ), a: clean(LIMITS.faqA) })).max(12).transform(a => a.filter(f => f.q && f.a)).optional(),
});

export const contentSchema = z
  .object({
    texts: z.record(z.string(), clean(LIMITS.text)),
    images: z.record(z.string(), imageRef),
    conditions: z.record(z.string(), conditionEdit),
    seo: z.record(z.string(), z.object({ title: clean(LIMITS.title).optional(), description: clean(LIMITS.description).optional() })),
  })
  .superRefine((c, ctx) => {
    for (const k of Object.keys(c.texts)) if (!slotKeys.has(k)) ctx.addIssue({ code: "custom", message: `Texte inconnu : ${k}` });
    for (const k of Object.keys(c.images)) if (!imageKeys.has(k)) ctx.addIssue({ code: "custom", message: `Photo inconnue : ${k}` });
    for (const k of Object.keys(c.conditions)) if (!conditionSlugs.has(k)) ctx.addIssue({ code: "custom", message: `Page inconnue : ${k}` });
    for (const k of Object.keys(c.seo)) if (!pagePaths.has(k)) ctx.addIssue({ code: "custom", message: `Page inconnue : ${k}` });
  })
  .transform((c): SiteContent => ({
    // An empty text means "use the original wording".
    texts: Object.fromEntries(Object.entries(c.texts).filter(([, v]) => v !== "")),
    images: c.images,
    conditions: Object.fromEntries(Object.entries(c.conditions).filter(([, v]) => Object.keys(v).length > 0)),
    seo: Object.fromEntries(
      Object.entries(c.seo)
        .map(([k, v]) => [k, { ...(v.title ? { title: v.title } : {}), ...(v.description ? { description: v.description } : {}) }] as const)
        .filter(([, v]) => Object.keys(v).length > 0),
    ),
  }));

/** Reads what is stored, never throwing: a bad record just means "no edits". */
export function parseContent(raw: unknown): SiteContent {
  const r = contentSchema.safeParse(raw);
  return r.success ? r.data : EMPTY_CONTENT;
}

/** Media ids referenced by a content record. */
export function mediaIdsOf(c: SiteContent): Set<number> {
  return new Set(Object.values(c.images).filter(i => i.src.startsWith("/media/")).map(i => Number(i.src.slice("/media/".length))));
}

// ── applying edits ──────────────────────────────────────────────────────────

export const textOf = (c: SiteContent, key: string): string => c.texts[key] || DEFAULT_TEXTS[key] || "";

export function resolveCondition(base: Condition, c: SiteContent): Condition {
  const e = c.conditions[base.slug] ?? {};
  const img = c.images[base.slug];
  return {
    ...base,
    name: e.name || base.name,
    h1: e.h1 && e.h1[0] && e.h1[1] ? e.h1 : base.h1,
    lead: e.lead || base.lead,
    intro: e.intro?.length ? e.intro : base.intro,
    signs: e.signs?.length ? e.signs : base.signs,
    signsNote: e.signsNote ?? base.signsNote,
    how: e.how?.length ? e.how : base.how,
    faq: e.faq?.length ? e.faq : base.faq,
    photo: img ? { name: base.photo.name, pos: img.pos ?? base.photo.pos } : base.photo,
  };
}

/** Header photo as { url, pos } for a page, with the editor's choice taking precedence. */
export function pageImage(c: SiteContent, key: string): { url: string; pos: string } {
  const def = PAGE_IMAGES.find(p => p.key === key)!;
  const img = c.images[key];
  return { url: img?.src ?? def.src, pos: img?.pos ?? def.pos };
}

/** Title and description of a page after the cabinet's Google edits. */
export function applySeo(page: PageSeo, c: SiteContent): PageSeo {
  const e = c.seo[page.path];
  if (!e) return page;
  return { ...page, title: e.title || page.title, description: e.description || page.description };
}
