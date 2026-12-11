import { trpc } from "@/lib/trpc";
import { EMPTY_CONTENT, parseContent, textOf, type SiteContent } from "@shared/content";

/** The server embeds the cabinet's edits in the page, so the first paint already shows them. */
function readEmbedded(): SiteContent | undefined {
  try {
    const el = document.getElementById("site-content");
    return el?.textContent ? parseContent(JSON.parse(el.textContent)) : undefined;
  } catch {
    return undefined;
  }
}
const embedded = typeof document === "undefined" ? undefined : readEmbedded();

/** Texts, photos and Google titles as edited from the dashboard (the built-in wording where nothing was edited). */
export function useContent(): SiteContent {
  const q = trpc.content.get.useQuery(undefined, { initialData: embedded, staleTime: 60_000, retry: 1 });
  return q.data ?? EMPTY_CONTENT;
}

/** t("home.hero.title") gives the edited text, or the original when it was not edited. */
export function useT() {
  const content = useContent();
  return (key: string) => textOf(content, key);
}
