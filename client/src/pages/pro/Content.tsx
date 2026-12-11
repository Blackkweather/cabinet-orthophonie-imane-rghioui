import Rich from "@/components/Rich";
import { trpc } from "@/lib/trpc";
import {
  DEFAULT_TEXTS, LIMITS, PAGE_IMAGES, TEXT_GROUPS, resolveCondition,
  type ConditionEdit, type ImageRef, type SiteContent, type TextSlot,
} from "@shared/content";
import { CONDITIONS } from "@shared/conditions";
import { PAGES } from "@shared/seo";
import { Check, ExternalLink, ImagePlus, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ErrorLine, Heading } from "./shared";

// ── draft model: what the editor holds while typing ──────────────────────────

type CondForm = { name: string; h1a: string; h1b: string; lead: string; intro: string; signs: string; signsNote: string; how: string; faq: Array<{ q: string; a: string }> };
type SeoForm = { title: string; description: string };
type Draft = { texts: Record<string, string>; images: Record<string, ImageRef>; conds: Record<string, CondForm>; seo: Record<string, SeoForm> };

const paras = (s: string) => s.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
const rows = (s: string) => s.split("\n").map(x => x.trim()).filter(Boolean);

function fromContent(c: SiteContent): Draft {
  return {
    texts: { ...c.texts },
    images: { ...c.images },
    conds: Object.fromEntries(CONDITIONS.map(base => {
      const r = resolveCondition(base, c);
      return [base.slug, { name: r.name, h1a: r.h1[0], h1b: r.h1[1], lead: r.lead, intro: r.intro.join("\n\n"), signs: r.signs.join("\n"), signsNote: r.signsNote ?? "", how: r.how.join("\n"), faq: r.faq.map(f => ({ ...f })) }];
    })),
    seo: Object.fromEntries(PAGES.map(p => [p.path, { title: c.seo[p.path]?.title ?? p.title, description: c.seo[p.path]?.description ?? p.description }])),
  };
}

/** Only what differs from the built-in wording is kept, so untouched text keeps following the defaults. */
function toContent(d: Draft): SiteContent {
  const texts = Object.fromEntries(Object.entries(d.texts).filter(([k, v]) => v.trim() !== "" && v.trim() !== DEFAULT_TEXTS[k]));
  const conditions: Record<string, ConditionEdit> = {};
  for (const base of CONDITIONS) {
    const f = d.conds[base.slug];
    const e: ConditionEdit = {};
    if (f.name.trim() && f.name.trim() !== base.name) e.name = f.name.trim();
    if (f.h1a.trim() && f.h1b.trim() && (f.h1a.trim() !== base.h1[0] || f.h1b.trim() !== base.h1[1])) e.h1 = [f.h1a.trim(), f.h1b.trim()];
    if (f.lead.trim() && f.lead.trim() !== base.lead) e.lead = f.lead.trim();
    const intro = paras(f.intro); if (intro.length && JSON.stringify(intro) !== JSON.stringify(base.intro)) e.intro = intro;
    const signs = rows(f.signs); if (signs.length && JSON.stringify(signs) !== JSON.stringify(base.signs)) e.signs = signs;
    if (f.signsNote.trim() !== (base.signsNote ?? "")) e.signsNote = f.signsNote.trim();
    const how = rows(f.how); if (how.length && JSON.stringify(how) !== JSON.stringify(base.how)) e.how = how;
    const faq = f.faq.map(x => ({ q: x.q.trim(), a: x.a.trim() })).filter(x => x.q && x.a);
    if (faq.length && JSON.stringify(faq) !== JSON.stringify(base.faq)) e.faq = faq;
    if (Object.keys(e).length) conditions[base.slug] = e;
  }
  const seo: SiteContent["seo"] = {};
  for (const p of PAGES) {
    const f = d.seo[p.path];
    const e: { title?: string; description?: string } = {};
    if (f.title.trim() && f.title.trim() !== p.title) e.title = f.title.trim();
    if (f.description.trim() && f.description.trim() !== p.description) e.description = f.description.trim();
    if (Object.keys(e).length) seo[p.path] = e;
  }
  return { texts, images: d.images, conditions, seo };
}

// ── photos ──────────────────────────────────────────────────────────────────

/** Shrinks a photo in the browser (max 1800 px, WebP) so uploads stay light and the site stays fast. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Choisissez une image (JPEG, PNG ou WebP).");
  const bmp = await createImageBitmap(file).catch(() => { throw new Error("Cette image ne peut pas être lue."); });
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const encode = (type: string, q: number) => new Promise<Blob | null>(res => canvas.toBlob(res, type, q));
  for (const q of [0.82, 0.7, 0.55]) {
    let blob = await encode("image/webp", q);
    if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", q + 0.03);
    if (blob && blob.size <= 2.8 * 1024 * 1024) return blob;
  }
  throw new Error("Photo trop lourde, même après réduction. Essayez une image plus petite.");
}

async function uploadPhoto(file: File): Promise<string> {
  const blob = await shrink(file);
  const r = await fetch("/api/media", { method: "POST", headers: { "Content-Type": blob.type }, body: blob, credentials: "same-origin" });
  const j = (await r.json().catch(() => ({}))) as { src?: string; error?: string };
  if (!r.ok || !j.src) throw new Error(j.error ?? "L’envoi de la photo a échoué.");
  return j.src;
}

const parsePos = (pos: string): [number, number] => {
  const word = (w: string) => {
    if (w === "left" || w === "top") return 0;
    if (w === "right" || w === "bottom") return 100;
    const n = Number.parseFloat(w);
    return w === "center" || Number.isNaN(n) ? 50 : n;
  };
  const [x = "50%", y = "50%"] = pos.trim().split(/\s+/);
  return [Math.min(100, Math.max(0, word(x))), Math.min(100, Math.max(0, word(y)))];
};

function PhotoField({ imageKey, label, value, onChange }: { imageKey: string; label: string; value: ImageRef | undefined; onChange: (v: ImageRef | undefined) => void }) {
  const def = PAGE_IMAGES.find(p => p.key === imageKey)!;
  const pos = value?.pos ?? def.pos;
  const [x, y] = parsePos(pos);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setError("");
    try { onChange({ src: await uploadPhoto(file), pos }); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  const setPos = (nx: number, ny: number) => onChange({ src: value?.src ?? def.src, pos: `${nx}% ${ny}%` } as ImageRef);

  return (
    <div className="ct-photo">
      <div className="ct-photo-frame" style={{ backgroundImage: `url('${value?.src ?? def.src}')`, backgroundPosition: `${x}% ${y}%` }} role="img" aria-label={`Photo : ${label}`} />
      <div className="ct-photo-side">
        <strong>Photo d’en-tête</strong>
        <p className="muted-small">Elle s’affiche en grand au-dessus du titre de la page. Choisissez une photo large ; elle est réduite automatiquement.</p>
        <div className="ct-actions">
          <button type="button" className="chip-button" disabled={busy} onClick={() => input.current?.click()}><ImagePlus size={13} /> {busy ? "Envoi…" : "Changer la photo"}</button>
          {(value?.src || value?.pos) && <button type="button" className="chip-button" onClick={() => onChange(undefined)}><RotateCcw size={13} /> Photo d’origine</button>}
          <input ref={input} type="file" accept="image/*" hidden onChange={e => pick(e.target.files?.[0])} />
        </div>
        <label className="ct-range">Cadrage horizontal<input type="range" min={0} max={100} value={x} onChange={e => setPos(Number(e.target.value), y)} /></label>
        <label className="ct-range">Cadrage vertical<input type="range" min={0} max={100} value={y} onChange={e => setPos(x, Number(e.target.value))} /></label>
        {error && <p className="bk-error" role="alert">{error}</p>}
      </div>
    </div>
  );
}

// ── fields ──────────────────────────────────────────────────────────────────

function Counter({ n, soft, max }: { n: number; soft: number; max: number }) {
  return <small className={`ct-count${n > soft ? " warn" : ""}${n > max ? " over" : ""}`}>{n} / {soft} conseillés</small>;
}

function TextFieldRow({ slot, value, onChange }: { slot: TextSlot; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const shown = value ?? slot.default;
  const changed = shown.trim() !== slot.default;
  const common = { value: shown, maxLength: LIMITS.text, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value) };
  return (
    <div className="ct-field">
      <div className="ct-label"><label>{slot.label}</label>{changed && <button type="button" className="ct-reset" onClick={() => onChange(undefined)}><RotateCcw size={12} /> Texte d’origine</button>}</div>
      {slot.kind === "line" ? <input {...common} /> : <textarea rows={slot.kind === "heading" ? 3 : 4} {...common} />}
      {slot.kind === "heading" && (
        <p className="ct-hint">Un retour à la ligne passe à la ligne suivante. Entourez des mots de *étoiles* pour les mettre en italique.
          <span className="ct-preview"><Rich text={shown} /></span></p>
      )}
    </div>
  );
}

function ViewLink({ path }: { path: string }) {
  return <a className="link-button" href={path} target="_blank" rel="noopener noreferrer">Voir la page <ExternalLink size={12} /></a>;
}

// ── sections ────────────────────────────────────────────────────────────────

function PageTexts({ id, d, set }: { id: "home" | "approche" | "cabinet" | "contact"; d: Draft; set: (fn: (d: Draft) => Draft) => void }) {
  const group = TEXT_GROUPS.find(g => g.id === id)!;
  const photo = PAGE_IMAGES.find(p => p.key === id);
  return (
    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>{group.label}</h3><p>Textes de la page. Laissez un champ vide pour revenir au texte d’origine.</p></div><ViewLink path={group.path} /></div>
      {photo && <PhotoField imageKey={photo.key} label={group.label} value={d.images[photo.key]} onChange={v => set(x => { const images = { ...x.images }; if (v) images[photo.key] = v; else delete images[photo.key]; return { ...x, images }; })} />}
      {id === "home" && <p className="muted-small ct-note">Sur l’accueil, l’illustration de Tanger en haut de page fait partie du design et n’est pas remplaçable.</p>}
      {group.slots.map(slot => (
        <TextFieldRow key={slot.key} slot={slot} value={d.texts[slot.key]} onChange={v => set(x => { const texts = { ...x.texts }; if (v === undefined) delete texts[slot.key]; else texts[slot.key] = v; return { ...x, texts }; })} />
      ))}
    </div>
  );
}

function ConditionEditor({ slug, d, set }: { slug: string; d: Draft; set: (fn: (d: Draft) => Draft) => void }) {
  const base = CONDITIONS.find(c => c.slug === slug)!;
  const f = d.conds[slug];
  const upd = (patch: Partial<CondForm>) => set(x => ({ ...x, conds: { ...x.conds, [slug]: { ...x.conds[slug], ...patch } } }));
  const setFaq = (i: number, patch: Partial<{ q: string; a: string }>) => upd({ faq: f.faq.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return (
    <div className="panel settings-block">
      <div className="panel-heading"><div><h3>{base.name}</h3><p>Page « {base.name} » : tout son contenu est modifiable.</p></div><ViewLink path={`/troubles/${slug}`} /></div>
      <PhotoField imageKey={slug} label={base.name} value={d.images[slug]} onChange={v => set(x => { const images = { ...x.images }; if (v) images[slug] = v; else delete images[slug]; return { ...x, images }; })} />
      <div className="form-grid">
        <label>Nom court (menus et cartes)<input value={f.name} maxLength={60} onChange={e => upd({ name: e.target.value })} /></label>
        <span />
        <label>Titre, ligne 1<input value={f.h1a} maxLength={60} onChange={e => upd({ h1a: e.target.value })} /></label>
        <label>Titre, ligne 2 (en italique)<input value={f.h1b} maxLength={60} onChange={e => upd({ h1b: e.target.value })} /></label>
        <label className="span2">Phrase d’accroche<textarea rows={2} value={f.lead} maxLength={LIMITS.text} onChange={e => upd({ lead: e.target.value })} /></label>
        <label className="span2">Présentation (séparez les paragraphes par une ligne vide)<textarea rows={8} value={f.intro} onChange={e => upd({ intro: e.target.value })} /></label>
        <label className="span2">Quand en parler (une ligne par signe)<textarea rows={6} value={f.signs} onChange={e => upd({ signs: e.target.value })} /></label>
        <label className="span2">Note sous la liste des signes (facultative)<textarea rows={3} value={f.signsNote} maxLength={LIMITS.text} onChange={e => upd({ signsNote: e.target.value })} /></label>
        <label className="span2">Comment nous travaillons (une ligne par étape)<textarea rows={5} value={f.how} onChange={e => upd({ how: e.target.value })} /></label>
      </div>
      <div className="ct-faq">
        <div className="ct-label"><label>Questions fréquentes</label></div>
        {f.faq.map((item, i) => (
          <div className="ct-faq-item" key={i}>
            <input aria-label={`Question ${i + 1}`} placeholder="Question" value={item.q} maxLength={LIMITS.faqQ} onChange={e => setFaq(i, { q: e.target.value })} />
            <textarea aria-label={`Réponse ${i + 1}`} placeholder="Réponse" rows={3} value={item.a} maxLength={LIMITS.faqA} onChange={e => setFaq(i, { a: e.target.value })} />
            <button type="button" className="row-more" aria-label="Retirer cette question" onClick={() => upd({ faq: f.faq.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
          </div>
        ))}
        {f.faq.length < 12 && <button type="button" className="chip-button" onClick={() => upd({ faq: [...f.faq, { q: "", a: "" }] })}><Plus size={13} /> Ajouter une question</button>}
      </div>
      <button type="button" className="chip-button warn ct-restore" onClick={() => { if (confirm(`Rétablir tous les textes d’origine de la page « ${base.name} » ?`)) set(x => ({ ...x, conds: { ...x.conds, [slug]: fromContent({ texts: {}, images: {}, conditions: {}, seo: {} }).conds[slug] } })); }}><RotateCcw size={13} /> Rétablir les textes d’origine de cette page</button>
    </div>
  );
}

function GoogleEditor({ d, set }: { d: Draft; set: (fn: (d: Draft) => Draft) => void }) {
  const origin = typeof window === "undefined" ? "" : window.location.host;
  return <>
    <p className="muted-small ct-note">Ce que Google affiche dans ses résultats pour chaque page : un titre (environ 60 caractères) et une description (environ 155). Soignez-les : c’est ce qui donne envie de cliquer.</p>
    {PAGES.map(p => {
      const f = d.seo[p.path];
      const upd = (patch: Partial<SeoForm>) => set(x => ({ ...x, seo: { ...x.seo, [p.path]: { ...x.seo[p.path], ...patch } } }));
      return (
        <div className="panel settings-block" key={p.path}>
          <div className="panel-heading"><div><h3>{p.crumb ?? "Accueil"}</h3><p>{p.path}</p></div><ViewLink path={p.path} /></div>
          <div className="ct-snippet" aria-hidden="true"><small>{origin}{p.path === "/" ? "" : p.path}</small><strong>{f.title || p.title}</strong><span>{f.description || p.description}</span></div>
          <div className="ct-field"><div className="ct-label"><label>Titre Google</label><Counter n={f.title.length} soft={60} max={LIMITS.title} /></div><input value={f.title} maxLength={LIMITS.title} onChange={e => upd({ title: e.target.value })} /></div>
          <div className="ct-field"><div className="ct-label"><label>Description Google</label><Counter n={f.description.length} soft={155} max={LIMITS.description} /></div><textarea rows={3} value={f.description} maxLength={LIMITS.description} onChange={e => upd({ description: e.target.value })} /></div>
        </div>
      );
    })}
  </>;
}

// ── tab ─────────────────────────────────────────────────────────────────────

const SECTIONS = [
  { id: "home", label: "Accueil" }, { id: "approche", label: "Notre approche" }, { id: "cabinet", label: "Le cabinet" },
  { id: "contact", label: "Contact" }, { id: "troubles", label: "Pages troubles" }, { id: "google", label: "Google" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

export function ContentTab() {
  const q = trpc.admin.content.get.useQuery(undefined, { refetchOnWindowFocus: false, staleTime: 0, gcTime: 0 });
  if (q.isLoading) return <p className="empty-note">Chargement…</p>;
  if (!q.data) return <ErrorLine error={q.error} />;
  return <ContentEditor initial={q.data} />;
}

function ContentEditor({ initial }: { initial: SiteContent }) {
  const utils = trpc.useUtils();
  const [d, setD] = useState<Draft>(() => fromContent(initial));
  const [baseline, setBaseline] = useState(() => JSON.stringify(toContent(fromContent(initial))));
  const [section, setSection] = useState<SectionId>("home");
  const [slug, setSlug] = useState(CONDITIONS[0].slug);
  const [saved, setSaved] = useState(false);
  const [lastSaved, setLastSaved] = useState(initial);
  const current = useMemo(() => JSON.stringify(toContent(d)), [d]);
  const dirty = current !== baseline;

  const save = trpc.admin.content.save.useMutation({
    onSuccess: r => {
      const next = fromContent(r);
      setD(next); setBaseline(JSON.stringify(toContent(next))); setLastSaved(r); setSaved(true);
      utils.content.get.setData(undefined, r);
      utils.admin.content.get.invalidate();
    },
  });
  const set = (fn: (d: Draft) => Draft) => { setSaved(false); setD(fn); };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return <>
    <Heading kicker="Site public" title="Contenu" sub="Modifiez les textes, les photos et les titres affichés sur Google. Les changements apparaissent sur le site dès l’enregistrement." action={
      <button className="button button-coral" disabled={save.isPending || !dirty} onClick={() => save.mutate(toContent(d) as never)}>{save.isPending ? "Enregistrement…" : <>Enregistrer <Check size={16} /></>}</button>
    } />
    <ErrorLine error={save.error} />
    {/* Reserved height: the message appearing must not push the form down while typing. */}
    <div className="ct-status" role="status">
      {saved && !dirty && <span className="ct-saved">Enregistré : le site affiche déjà vos modifications.</span>}
      {dirty && <span className="ct-dirty">Modifications non enregistrées.</span>}
    </div>

    <div className="ct-chips" role="tablist" aria-label="Parties du site">
      {SECTIONS.map(s => <button key={s.id} role="tab" aria-selected={section === s.id} className={`chip-button${section === s.id ? " on" : ""}`} onClick={() => setSection(s.id)}>{s.label}</button>)}
    </div>

    {(section === "home" || section === "approche" || section === "cabinet" || section === "contact") && <PageTexts id={section} d={d} set={set} />}
    {section === "troubles" && <>
      <div className="ct-chips" aria-label="Choisir une page trouble">
        {CONDITIONS.map(c => <button key={c.slug} className={`chip-button${slug === c.slug ? " on" : ""}`} onClick={() => setSlug(c.slug)}>{d.conds[c.slug].name}</button>)}
      </div>
      <ConditionEditor key={slug} slug={slug} d={d} set={set} />
    </>}
    {section === "google" && <GoogleEditor d={d} set={set} />}

    <div className="ct-savebar">
      <button className="button button-coral" disabled={save.isPending || !dirty} onClick={() => save.mutate(toContent(d) as never)}>{save.isPending ? "Enregistrement…" : <>Enregistrer <Check size={16} /></>}</button>
      {dirty && <button className="chip-button" onClick={() => { setD(fromContent(lastSaved)); setSaved(false); }}>Annuler les modifications</button>}
    </div>
  </>;
}
