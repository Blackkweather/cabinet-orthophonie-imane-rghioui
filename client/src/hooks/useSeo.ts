import { useEffect } from "react";
import { headModel, type PageSeo } from "@shared/seo";

const setMeta = (attr: "name" | "property", key: string, value: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = value;
};

/**
 * Keeps <head> in step with the route during client-side navigation.
 * (Crawlers and link previews get the same tags from the server on first load.)
 */
export function useSeo(page: PageSeo) {
  useEffect(() => {
    const model = headModel(page, window.location.origin);
    document.title = model.title;
    model.meta.forEach(([attr, key, value]) => setMeta(attr, key, value));

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = model.url;

    document.head.querySelector('script[type="application/ld+json"]')?.remove();
    if (model.jsonLd) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(model.jsonLd);
      document.head.appendChild(script);
    }
  }, [page]);
}
