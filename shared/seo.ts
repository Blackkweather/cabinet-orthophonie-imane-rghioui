import { CABINET, OPENING_HOURS } from "./booking";
import { CONDITIONS } from "./conditions";

/** One source of truth for every public page's search and social metadata. */

export const SITE = {
  name: "Cabinet d’Orthophonie Imane Rghioui",
  shortName: "Imane Rghioui · Orthophoniste",
  locale: "fr_MA",
  lang: "fr",
  city: "Tanger",
  country: "MA",
  themeColor: "#203c42",
} as const;

export type PageSeo = {
  path: string;
  title: string;
  description: string;
  /** Path of the 1200x630 share image. */
  image: string;
  imageAlt: string;
  /** Page name used in breadcrumbs (omit for the home page). */
  crumb?: string;
  noindex?: boolean;
};

export const PAGES: PageSeo[] = [
  {
    path: "/",
    title: "Orthophoniste à Tanger | Cabinet Imane Rghioui",
    description:
      "Cabinet d’orthophonie à Tanger : bilan, suivi et accompagnement pour enfants, adolescents et adultes. Prenez rendez-vous en ligne avec Imane Rghioui.",
    image: "/og/home.jpg",
    imageAlt: "Patio ouvert sur la mer à Tanger : « Redonner du sens à chaque mot »",
  },
  {
    path: "/approche",
    title: "Notre approche orthophonique à Tanger | Imane Rghioui",
    description:
      "Écoute, objectifs concrets et outils simples à réutiliser à la maison : découvrez comment le cabinet d’Imane Rghioui construit un suivi sur mesure à Tanger.",
    image: "/og/approche.jpg",
    imageAlt: "Volets bleus et arches sur la mer : « Écouter avant d’accompagner »",
    crumb: "Notre approche",
  },
  {
    path: "/cabinet",
    title: "Le cabinet d’orthophonie | Tanger | Imane Rghioui",
    description:
      "Un cadre calme et lumineux, des supports adaptés et le temps nécessaire pour chaque séance : découvrez le cabinet d’orthophonie d’Imane Rghioui à Tanger.",
    image: "/og/cabinet.jpg",
    imageAlt: "Arche et mur ocre du cabinet : « Un lieu calme pour avancer »",
    crumb: "Le cabinet",
  },
  {
    path: "/contact",
    title: "Prendre rendez-vous | Orthophoniste à Tanger | Imane Rghioui",
    description:
      "Réservez en ligne votre bilan, une séance de suivi ou un entretien avec les parents au cabinet d’orthophonie d’Imane Rghioui, à Tanger.",
    image: "/og/contact.jpg",
    imageAlt: "Arches ouvertes sur la mer : « On commence quand vous êtes prêt »",
    crumb: "Rendez-vous",
  },
  {
    path: "/mentions-legales",
    title: "Mentions légales | Cabinet d’orthophonie Imane Rghioui",
    description: "Mentions légales du site du cabinet d’orthophonie d’Imane Rghioui à Tanger : éditeur, contact et conditions d’utilisation.",
    image: "/og/home.jpg",
    imageAlt: "Cabinet d’orthophonie Imane Rghioui, Tanger",
    crumb: "Mentions légales",
  },
  {
    path: "/confidentialite",
    title: "Confidentialité et données personnelles | Imane Rghioui",
    description: "Comment le cabinet d’orthophonie d’Imane Rghioui utilise vos données lors d’une prise de rendez-vous, combien de temps il les garde et comment exercer vos droits.",
    image: "/og/home.jpg",
    imageAlt: "Cabinet d’orthophonie Imane Rghioui, Tanger",
    crumb: "Confidentialité",
  },
];

/** Pages that exist but must stay out of search results. */
// One indexable page per condition, generated from shared/conditions.ts.
for (const c of CONDITIONS) {
  PAGES.push({
    path: `/troubles/${c.slug}`,
    title: c.title,
    description: c.description,
    image: `/og/${c.slug}.jpg`,
    imageAlt: `${c.name} : ${SITE.name}`,
    crumb: c.name,
  });
}

export const PRIVATE_PAGES: PageSeo[] = ["/auth", "/dashboard"].map(path => ({
  path,
  title: "Espace professionnel | Cabinet Imane Rghioui",
  description: "Espace réservé au cabinet.",
  image: "/og/home.jpg",
  imageAlt: SITE.name,
  noindex: true,
}));

PRIVATE_PAGES.push({
  path: "/annuler",
  title: "Annuler un rendez-vous | Cabinet Imane Rghioui",
  description: "Annulez votre rendez-vous avec votre référence.",
  image: "/og/home.jpg",
  imageAlt: SITE.name,
  noindex: true,
});

export const NOT_FOUND_PAGE: PageSeo = {
  path: "/404",
  title: "Page introuvable | Cabinet Imane Rghioui",
  description: "Cette page n’existe pas.",
  image: "/og/home.jpg",
  imageAlt: SITE.name,
  noindex: true,
};

export const findPage = (path: string): PageSeo | undefined => {
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return [...PAGES, ...PRIVATE_PAGES].find(p => p.path === clean);
};

const abs = (origin: string, p: string) => origin.replace(/\/+$/, "") + p;

const DAY_IDS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function openingHoursSpec() {
  return Object.entries(OPENING_HOURS).flatMap(([day, windows]) =>
    windows.map(([opens, closes]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAY_IDS[Number(day)], opens, closes })),
  );
}

/** Structured data: the practice, the site, and where this page sits in it. */
export function jsonLd(page: PageSeo, origin: string) {
  const business = {
    "@type": "MedicalBusiness",
    "@id": abs(origin, "/#cabinet"),
    name: SITE.name,
    url: abs(origin, "/"),
    image: abs(origin, "/og/home.jpg"),
    description: PAGES[0].description,
    areaServed: { "@type": "City", name: SITE.city },
    address: { "@type": "PostalAddress", addressLocality: SITE.city, addressCountry: SITE.country, ...(CABINET.streetAddress ? { streetAddress: CABINET.streetAddress } : {}) },
    ...(CABINET.phone ? { telephone: CABINET.phone } : {}),
    ...(CABINET.email ? { email: CABINET.email } : {}),
    ...(CABINET.mapsUrl ? { hasMap: CABINET.mapsUrl } : {}),
    ...(CABINET.showHours ? { openingHoursSpecification: openingHoursSpec() } : {}),
    founder: { "@type": "Person", name: "Imane Rghioui", jobTitle: "Orthophoniste" },
  };
  const graph: object[] = [
    business,
    { "@type": "WebSite", "@id": abs(origin, "/#site"), url: abs(origin, "/"), name: SITE.name, inLanguage: SITE.lang, publisher: { "@id": abs(origin, "/#cabinet") } },
  ];
  if (page.crumb) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: abs(origin, "/") },
        { "@type": "ListItem", position: 2, name: page.crumb, item: abs(origin, page.path) },
      ],
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/** The <head> tags every page needs, as plain data so server and browser build identical output. */
export function headModel(page: PageSeo, origin: string) {
  const url = abs(origin, page.path === "/" ? "/" : page.path);
  const image = abs(origin, page.image);
  return {
    title: page.title,
    url,
    meta: [
      ["name", "description", page.description],
      ["name", "robots", page.noindex ? "noindex,nofollow" : "index,follow,max-image-preview:large"],
      ["property", "og:type", "website"],
      ["property", "og:site_name", SITE.name],
      ["property", "og:locale", SITE.locale],
      ["property", "og:title", page.title],
      ["property", "og:description", page.description],
      ["property", "og:url", url],
      ["property", "og:image", image],
      ["property", "og:image:width", "1200"],
      ["property", "og:image:height", "630"],
      ["property", "og:image:alt", page.imageAlt],
      ["name", "twitter:card", "summary_large_image"],
      ["name", "twitter:title", page.title],
      ["name", "twitter:description", page.description],
      ["name", "twitter:image", image],
      ["name", "twitter:image:alt", page.imageAlt],
    ] as Array<["name" | "property", string, string]>,
    jsonLd: page.noindex ? null : jsonLd(page, origin),
  };
}

export function sitemapXml(origin: string, lastmod: string): string {
  const urls = PAGES.map(
    p => `  <url><loc>${abs(origin, p.path === "/" ? "/" : p.path)}</loc><lastmod>${lastmod}</lastmod><priority>${p.path === "/" ? "1.0" : p.crumb === "Mentions légales" || p.crumb === "Confidentialité" ? "0.3" : "0.8"}</priority></url>`,
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(origin: string): string {
  return `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /auth\nDisallow: /dashboard\n\nSitemap: ${abs(origin, "/sitemap.xml")}\n`;
}
