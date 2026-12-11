import { describe, expect, it } from "vitest";
import { CONDITIONS } from "../shared/conditions";
import {
  DEFAULT_TEXTS, EMPTY_CONTENT, TEXT_SLOTS, applySeo, contentSchema, mediaIdsOf, pageImage, parseContent, resolveCondition, textOf,
} from "../shared/content";
import { PAGES } from "../shared/seo";

const valid = (over: object = {}) => contentSchema.parse({ texts: {}, images: {}, conditions: {}, seo: {}, ...over });

describe("editable content", () => {
  it("has a default for every text slot, so an empty database shows a complete site", () => {
    expect(TEXT_SLOTS.length).toBeGreaterThan(30);
    for (const slot of TEXT_SLOTS) expect(slot.default.trim(), slot.key).not.toBe("");
    expect(new Set(TEXT_SLOTS.map(s => s.key)).size).toBe(TEXT_SLOTS.length);
  });

  it("falls back to the original wording for anything not edited", () => {
    expect(textOf(EMPTY_CONTENT, "home.hero.lead")).toBe(DEFAULT_TEXTS["home.hero.lead"]);
    expect(textOf(valid({ texts: { "home.hero.lead": "Autre" } }), "home.hero.lead")).toBe("Autre");
  });

  it("drops empty texts (an empty field means 'use the original')", () => {
    expect(valid({ texts: { "home.hero.lead": "   " } }).texts).toEqual({});
  });

  it("rejects unknown keys, foreign photo addresses and oversize text", () => {
    expect(() => valid({ texts: { "no.such.key": "x" } })).toThrow();
    expect(() => valid({ images: { contact: { src: "https://evil.example/x.webp" } } })).toThrow();
    expect(() => valid({ images: { contact: { src: "/media/1/../../etc" } } })).toThrow();
    expect(() => valid({ images: { nope: { src: "/media/1" } } })).toThrow();
    expect(() => valid({ conditions: { "no-such-page": { lead: "x" } } })).toThrow();
    expect(() => valid({ texts: { "home.hero.lead": "x".repeat(1501) } })).toThrow();
    expect(() => valid({ seo: { "/nope": { title: "x" } } })).toThrow();
  });

  it("accepts an uploaded photo or a built-in one with new framing, and lists only uploaded ids", () => {
    const c = valid({ images: { contact: { src: "/media/12", pos: "30% 60%" }, approche: { src: "/assets/photo-approche.webp", pos: "10% 90%" } } });
    expect([...mediaIdsOf(c)]).toEqual([12]);
    expect(pageImage(c, "contact")).toEqual({ url: "/media/12", pos: "30% 60%" });
    expect(pageImage(EMPTY_CONTENT, "approche").url).toBe("/assets/photo-approche.webp");
  });

  it("merges condition edits and keeps the rest of the page as written", () => {
    const base = CONDITIONS[0];
    const c = valid({ conditions: { [base.slug]: { lead: "Nouvelle phrase.", faq: [{ q: "Q ?", a: "R." }, { q: "", a: "orpheline" }] } } });
    const r = resolveCondition(base, c);
    expect(r.lead).toBe("Nouvelle phrase.");
    expect(r.faq).toEqual([{ q: "Q ?", a: "R." }]);
    expect(r.intro).toEqual(base.intro);
    expect(resolveCondition(base, EMPTY_CONTENT)).toEqual(base);
  });

  it("applies Google title and description edits to a page", () => {
    const page = PAGES[3];
    const c = valid({ seo: { [page.path]: { title: "Nouveau titre" } } });
    expect(applySeo(page, c)).toMatchObject({ title: "Nouveau titre", description: page.description });
    expect(applySeo(page, EMPTY_CONTENT)).toBe(page);
  });

  it("never throws on a corrupted stored record", () => {
    expect(parseContent({ texts: 42 })).toEqual(EMPTY_CONTENT);
    expect(parseContent(null)).toEqual(EMPTY_CONTENT);
    expect(parseContent("garbage")).toEqual(EMPTY_CONTENT);
  });
});
