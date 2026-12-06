import "server-only";

/** A page the agent read. `text` is what claims are verified against. */
export interface Page {
  url: string;
  title: string;
  text: string;
  /** "fetch": we downloaded the HTML ourselves. "gemini": extracted via Gemini's URL context tool (JS-rendered pages). */
  via: "fetch" | "gemini";
}

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 OAuthFieldGuideBot/0.1";

/** Per-page cap. Scope reference pages can be huge; the start usually holds what matters. */
export const PAGE_CHAR_CAP = 40_000;

export async function fetchPage(url: string, signal?: AbortSignal, timeoutMs = 15_000): Promise<Page | null> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  const onAbort = () => ac.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5", "accept-language": "en" },
      redirect: "follow",
      signal: ac.signal,
    });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!/html|text\/plain|markdown/.test(type)) return null;
    const raw = await res.text();
    const finalUrl = res.url || url;
    if (/html/.test(type)) {
      const { title, text } = htmlToText(raw);
      return { url: finalUrl, title: title || new URL(finalUrl).host, text: text.slice(0, PAGE_CHAR_CAP), via: "fetch" };
    }
    return { url: finalUrl, title: new URL(finalUrl).host, text: raw.slice(0, PAGE_CHAR_CAP), via: "fetch" };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
    signal?.removeEventListener("abort", onAbort);
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", mdash: "—", ndash: "–", hellip: "…" };

export function htmlToText(html: string): { title: string; text: string } {
  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim());
  // Prefer the main content when the page marks it.
  const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html.match(/<article[\s\S]*?<\/article>/i)?.[0] ?? html;
  let s = main
    .replace(/<(script|style|noscript|svg|template|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(nav|footer|header|aside)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/pre|\/table)[^>]*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<h([1-6])[^>]*>/gi, (_m, n) => "\n" + "#".repeat(Number(n)) + " ")
    .replace(/<t[dh][^>]*>/gi, " | ")
    .replace(/<[^>]+>/g, " ");
  s = decode(s)
    .replace(/[ \t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { title, text: s };
}

function decode(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, d) => safeChar(parseInt(d, 10)))
    .replace(/&([a-z0-9#]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}
function safeChar(n: number) {
  try {
    return String.fromCodePoint(n);
  } catch {
    return " ";
  }
}

/** Normalise text for quote matching: lowercase, unify quotes/dashes, drop punctuation, collapse spaces. */
export function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—−]/g, "-")
    .replace(/[^a-z0-9'\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Does `quote` appear in `text`? Exact match after normalisation, or ≥85% of the
 * quote's 6-word shingles appear (tolerates small edits, ellipses and markup noise).
 */
export function quoteFound(quote: string, text: string): boolean {
  const q = norm(quote);
  if (q.length < 12) return false;
  const t = norm(text);
  if (t.includes(q)) return true;
  const words = q.split(" ");
  if (words.length < 8) return false;
  const n = 6;
  let hit = 0;
  let total = 0;
  for (let i = 0; i + n <= words.length; i++) {
    total++;
    if (t.includes(words.slice(i, i + n).join(" "))) hit++;
  }
  return total > 0 && hit / total >= 0.85;
}
