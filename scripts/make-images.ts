// Regenerates the social-share images (1200x630) and the favicon set from the site's own artwork.
// Run: pnpm make-images   (output is committed, so builds don't need sharp)
import sharp from "sharp";
import path from "node:path";
import fs from "node:fs/promises";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "client/public");
const SRC = path.join(ROOT, "assets-src");
const SCENE = path.join(SRC, "tangier-scene.jpg");
const W = 1200, H = 630;
const NAVY = "21,49,54";

type Card = {
  file: string;
  crop: { left: number; top: number; width: number; height: number };
  side: "left" | "right";
  lines: string[];
  /** index of the line set in italic peach, like the site's headlines */
  accent: number;
  /** When set, the share image is built from this photo instead of the Tanger scene. */
  photo?: string;
};

import { CONDITIONS } from "../shared/conditions";

/** Stock photos (see assets-src/photos/CREDITS.md): source file in assets-src/photos -> /assets/photo-<name>.webp */
const PHOTOS: Record<string, string> = {
  approche: "3985024", contact: "7447262", begaiement: "40092265", aphasie: "39192362",
  autisme: "7943248", dyslexie: "41059075", retard: "36713062",
};

/** Cards whose photo is mirrored so its subject sits on the side opposite the headline. */
/** Cards where the headline would cover the subject of the photo: keep the Tanger scene. */
const SCENE_CARD = new Set(["begaiement"]);
const FLOP = new Set(["dyslexie", "retard-de-langage"]);

/** Portrait photos pre-cropped to a landscape band around the subjects. */
const PHOTO_CROP: Record<string, { left: number; top: number; width: number; height: number }> = {
  contact: { left: 0, top: 1030, width: 1600, height: 720 },
};
const photoSrc = (name: string) => {
  const img = sharp(path.join(SRC, "photos", `${PHOTOS[name]}.jpg`));
  return PHOTO_CROP[name] ? img.extract(PHOTO_CROP[name]) : img;
};

const CARDS: Card[] = [
  { file: "home", crop: { left: 980, top: 300, width: 1700, height: 893 }, side: "left", lines: ["Redonner", "du sens", "à chaque mot."], accent: 1 },
  { file: "approche", crop: { left: 640, top: 420, width: 1500, height: 788 }, side: "left", lines: ["Écouter avant", "d’accompagner."], accent: 1, photo: "approche" },
  { file: "cabinet", crop: { left: 0, top: 180, width: 1700, height: 893 }, side: "right", lines: ["Un lieu calme", "pour avancer."], accent: 1 },
  { file: "contact", crop: { left: 1250, top: 420, width: 1300, height: 683 }, side: "left", lines: ["On commence", "quand vous", "êtes prêt."], accent: 1, photo: "contact" },
  ...CONDITIONS.map(c => ({ file: c.slug, crop: c.card.crop, side: (FLOP.has(c.slug) ? "left" : c.card.side) as "left" | "right", lines: c.card.lines, accent: c.card.lines.length - 1, photo: SCENE_CARD.has(c.slug) ? undefined : c.photo.name })),
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const brandMark = (x: number, y: number) => `
  <rect x="${x}" y="${y + 18}" width="7" height="18" rx="3.5" fill="#1f7a8c"/>
  <rect x="${x + 11}" y="${y}" width="7" height="36" rx="3.5" fill="#A9C9D0"/>
  <rect x="${x + 22}" y="${y + 8}" width="7" height="28" rx="3.5" fill="#9fe0d3"/>`;

function overlay(c: Card) {
  const left = c.side === "left";
  const pad = 78;
  const anchor = left ? "start" : "end";
  const x = left ? pad : W - pad;
  const fontSize = c.lines.length === 3 ? 92 : 100;
  const lineH = fontSize * 0.98;
  const blockH = c.lines.length * lineH;
  const top = 168 + (3 - c.lines.length) * 28;
  const gradient = left
    ? `<linearGradient id="g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="rgb(${NAVY})" stop-opacity=".9"/><stop offset=".5" stop-color="rgb(${NAVY})" stop-opacity=".55"/><stop offset=".85" stop-color="rgb(${NAVY})" stop-opacity="0"/></linearGradient>`
    : `<linearGradient id="g" x1="1" x2="0" y1="0" y2="0"><stop offset="0" stop-color="rgb(${NAVY})" stop-opacity=".9"/><stop offset=".5" stop-color="rgb(${NAVY})" stop-opacity=".55"/><stop offset=".85" stop-color="rgb(${NAVY})" stop-opacity="0"/></linearGradient>`;
  const brandX = left ? pad : W - pad - 160;
  const headline = c.lines
    .map((line, i) => {
      const italic = i === c.accent;
      return `<text x="${x}" y="${top + fontSize * 0.8 + i * lineH}" text-anchor="${anchor}" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" letter-spacing="-4" ${italic ? 'font-style="italic" fill="#a6e3d6"' : 'fill="#FFFFFF"'}>${esc(line)}</text>`;
    })
    .join("");
  const ruleX = left ? pad : W - pad - 64;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>${gradient}<linearGradient id="b" x1="0" x2="0" y1="0" y2="1"><stop offset=".6" stop-color="rgb(${NAVY})" stop-opacity="0"/><stop offset="1" stop-color="rgb(${NAVY})" stop-opacity=".55"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#b)"/>
    ${brandMark(left ? pad : W - pad - 150, 56)}
    <text x="${left ? pad + 44 : W - pad - 150 + 44}" y="86" font-family="Georgia, serif" font-size="34" fill="#fff" letter-spacing="-1">imane</text>
    <text x="${left ? pad + 44 : W - pad - 150 + 44}" y="106" font-family="Arial, Helvetica, sans-serif" font-size="11" fill="#fff" fill-opacity=".75" letter-spacing="3.2">ORTHOPHONIE</text>
    <circle cx="${left ? pad + 4 : W - pad - 4}" cy="${top - 28}" r="4.5" fill="#1f7a8c"/>
    <text x="${left ? pad + 20 : W - pad - 20}" y="${top - 22}" text-anchor="${anchor}" font-family="Arial, Helvetica, sans-serif" font-size="15" font-weight="700" fill="#fff" fill-opacity=".82" letter-spacing="3.4">CABINET D’ORTHOPHONIE · TANGER</text>
    ${headline}
    <rect x="${ruleX}" y="${H - 88}" width="64" height="3" rx="1.5" fill="#1f7a8c"/>
    <text x="${x}" y="${H - 46}" text-anchor="${anchor}" font-family="Arial, Helvetica, sans-serif" font-size="19" fill="#fff" fill-opacity=".88" letter-spacing="1.2">Imane Rghioui · Orthophoniste</text>
  </svg>`);
}

async function ogImages() {
  await fs.mkdir(path.join(PUBLIC, "og"), { recursive: true });
  for (const c of CARDS) {
    const photo = c.photo ? photoSrc(c.photo) : null;
    if (photo && FLOP.has(c.file)) photo.flop();
    const base = photo
      ? photo.resize(W, H, { fit: "cover", position: ({ begaiement: "top" } as Record<string, string>)[c.file] ?? "attention" })
      : sharp(SCENE).extract(c.crop).resize(W, H, { fit: "cover" });
    await base
      .modulate({ saturation: 0.92 })
      .composite([{ input: overlay(c) }])
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(path.join(PUBLIC, "og", `${c.file}.jpg`));
    console.log("og/" + c.file + ".jpg");
  }
}

const iconSvg = (size: number, pad: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${pad ? 0 : 14}" fill="#1b3f4b"/>
  <g transform="translate(${pad ? 14 : 15} ${pad ? 14 : 14}) scale(${pad ? 1.14 : 1.03})">
    <rect x="3" y="22" width="7" height="16" rx="3.5" fill="#1f7a8c"/>
    <rect x="14" y="8" width="7" height="30" rx="3.5" fill="#A9C9D0"/>
    <rect x="25" y="15" width="7" height="23" rx="3.5" fill="#9fe0d3"/>
  </g></svg>`;

async function icons() {
  await fs.writeFile(path.join(PUBLIC, "favicon.svg"), iconSvg(64, 0));
  // Opaque square icons (iOS/Android apply their own rounding).
  for (const [name, size] of [["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512]] as const) {
    await sharp(Buffer.from(iconSvg(size, 1))).png().toFile(path.join(PUBLIC, name));
    console.log(name);
  }
  await sharp(Buffer.from(iconSvg(48, 0))).png().toFile(path.join(PUBLIC, "favicon-48.png"));
}

/** Web-sized versions of the parallax art (the originals are ~15 MB) and the sub-page header photos. */
async function art() {
  const out = path.join(PUBLIC, "assets");
  await fs.mkdir(out, { recursive: true });
  await sharp(SCENE).resize({ width: 2200 }).webp({ quality: 74 }).toFile(path.join(out, "tangier-scene.webp"));
  for (const layer of ["mid", "near"]) {
    await sharp(path.join(SRC, `tangier-${layer}.png`)).resize({ width: 2200 }).webp({ quality: 76, alphaQuality: 90 }).toFile(path.join(out, `tangier-${layer}.webp`));
  }
  const heroes: Array<[string, { left: number; top: number; width: number; height: number }]> = [
    ["approche", { left: 640, top: 430, width: 1800, height: 700 }],
    ["cabinet", { left: 0, top: 250, width: 1800, height: 700 }],
    ["contact", { left: 920, top: 470, width: 1800, height: 700 }],
  ];
  for (const [name, crop] of heroes) {
    await sharp(SCENE).extract(crop).resize({ width: 1920 }).webp({ quality: 72 }).toFile(path.join(out, `hero-${name}.webp`));
  }
  for (const name of Object.keys(PHOTOS)) {
    await photoSrc(name).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(out, `photo-${name}.webp`));
  }
  console.log("assets/*.webp");
}

await art();
await ogImages();
await icons();
