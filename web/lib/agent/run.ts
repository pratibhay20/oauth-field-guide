import "server-only";
import { generateText, Output } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { CATALOG } from "@/data/catalog";
import { LIMITS, type Guide, type Source, type Tier } from "../guide";
import type { GenerationEvent, GenerationRequest, StageId } from "../generation/types";
import { parseQuery } from "../generation/mock";
import { fetchPage, quoteFound, type Page } from "./pages";
import { DraftSchema, type Draft } from "./schema";

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});
const RESEARCH_MODEL = process.env.GEMINI_RESEARCH_MODEL ?? "gemini-flash-latest";
const WRITER_MODEL = process.env.GEMINI_WRITER_MODEL ?? "gemini-pro-latest";

/** Rough seconds per stage, for the ETA shown while the agent works. */
const STAGE_ETA: Record<StageId, number> = { discover: 35, read: 20, review: 35, write: 70, verify: 5 };
const MAX_PAGES = 14;
const MAX_GEMINI_READS = 4;

interface Found {
  url: string;
  hint?: "official" | "forum" | "community";
}
interface ReadSource {
  id: string;
  page: Page;
  type: Source["type"];
}

export function hasGeminiKey() {
  return Boolean(process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}

/**
 * The research agent. Yields the same `GenerationEvent`s as the mock, so the
 * request page doesn't care which one runs.
 *
 * discover → Gemini + Google Search finds official docs
 * read     → we fetch each page ourselves (Gemini URL context for JS-only pages)
 * review   → second search for review / verification / partner rules and forum reports
 * write    → Gemini writes a schema-v2 draft citing source ids, with verbatim quotes
 * verify   → every quote is matched against the fetched page; misses become "inferred"
 */
export async function* runAgent(req: GenerationRequest, signal?: AbortSignal): AsyncGenerator<GenerationEvent> {
  const parsed = parseQuery(req);
  const catalog = CATALOG.find(
    (c) => c.name.toLowerCase() === parsed.name.toLowerCase() || c.toolkit === parsed.slug.replace(/-/g, "_") || c.toolkit === parsed.slug,
  );
  const name = catalog?.name ?? parsed.name;
  const slug = parsed.slug;
  const website = req.website || catalog?.website || "";
  const toolkit = catalog?.toolkit ?? slug.replace(/-/g, "_");
  const started = Date.now();

  let remaining = Object.values(STAGE_ETA).reduce((a, b) => a + b, 0);
  yield { type: "started", id: `run_${started.toString(36)}`, slug, name, etaSeconds: remaining };
  const finishStage = function* (stage: StageId): Generator<GenerationEvent> {
    remaining -= STAGE_ETA[stage];
    yield { type: "eta", secondsRemaining: Math.max(0, remaining) };
    yield { type: "stage", stage, status: "done" };
  };

  // ── discover ──────────────────────────────────────────────────────────────
  yield { type: "stage", stage: "discover", status: "running" };
  yield { type: "log", message: `Searching Google for ${name}'s OAuth developer docs` };
  const discovered = await search(
    `Find the official developer documentation a developer needs to register their own OAuth 2.0 app with ${name}${website ? ` (${website})` : ""} so their users can connect it to an AI agent platform.
Cover: where to create/register an OAuth app, the authorization flow and redirect URIs, the scopes/permissions reference, and any app review, verification, distribution or marketplace rules.
Prefer specific docs pages over home pages.`,
    { wantDomain: true, max: 9 },
    signal,
  );
  const domains = discovered.domains.length ? discovered.domains : website ? [hostOf(website)] : [];
  if (domains.length) yield { type: "log", message: `Official domain: ${domains.join(", ")}`, level: "found" };
  for (const f of discovered.found.slice(0, 6)) yield { type: "log", message: "Found", url: f.url, level: "found" };
  if (!discovered.found.length) yield { type: "log", message: "Search returned no usable docs pages", level: "warn" };
  yield* finishStage("discover");

  // ── read ──────────────────────────────────────────────────────────────────
  yield { type: "stage", stage: "read", status: "running" };
  const sources: ReadSource[] = [];
  const seen = new Set<string>();
  const composioUrls = [`https://docs.composio.dev/toolkits/${toolkit.replace(/_/g, "-")}`, `https://docs.composio.dev/toolkits/${toolkit}`];
  let geminiReads = 0;
  const readAll = async function* (list: Found[]): AsyncGenerator<GenerationEvent> {
    const fresh = list.filter((f) => !seen.has(key(f.url))).slice(0, Math.max(0, MAX_PAGES - sources.length));
    fresh.forEach((f) => seen.add(key(f.url)));
    const pages = await Promise.all(fresh.map((f) => fetchPage(f.url, signal)));
    // JS-rendered or blocked pages: ask Gemini's URL context tool, all in parallel.
    await Promise.all(
      fresh.map(async (f, i) => {
        const p = pages[i];
        if ((p && p.text.length >= 800) || geminiReads >= MAX_GEMINI_READS) return;
        geminiReads++;
        const viaGemini = await readWithGemini(f.url, signal);
        if (viaGemini) pages[i] = viaGemini;
      }),
    );
    for (let i = 0; i < fresh.length; i++) {
      const page = pages[i];
      const f = fresh[i];
      if (!page || page.text.length < 300) {
        yield { type: "log", message: "Couldn't read page, skipped", url: f.url, level: "warn" };
        continue;
      }
      if (seen.has(key(page.url)) && key(page.url) !== key(f.url)) continue;
      seen.add(key(page.url));
      const id = `S${sources.length + 1}`;
      sources.push({ id, page, type: classify(page.url, domains, f.hint) });
      yield {
        type: "log",
        message: `Read [${id}] ${truncate(page.title, 70)} (${Math.round(page.text.length / 1000)}k chars${page.via === "gemini" ? ", via Gemini" : ""})`,
        url: page.url,
      };
    }
  };
  yield* readAll(discovered.found);
  // Composio's toolkit page says whether a managed app exists and which scopes it requests.
  let composioPage: ReadSource | undefined;
  for (const u of composioUrls) {
    if (composioPage) break;
    const before = sources.length;
    yield* readAll([{ url: u, hint: "official" }]);
    if (sources.length > before) composioPage = sources[sources.length - 1];
  }
  if (composioPage) {
    composioPage.type = "vendor";
    if (/^docs\.composio\.dev$/.test(composioPage.page.title)) composioPage.page.title = `${name} toolkit | Composio Docs`;
  }
  else yield { type: "log", message: `No Composio toolkit page found for "${toolkit}"`, level: "warn" };
  yield* finishStage("read");

  // ── review ────────────────────────────────────────────────────────────────
  yield { type: "stage", stage: "review", status: "running" };
  yield { type: "log", message: "Searching for app review, verification and partner program rules" };
  const review = await search(
    `How does ${name} review or approve third-party OAuth apps before other users or organizations can authorize them?
Look for: app review or verification requirements, security assessments, partner programs, marketplace/app directory listing, restricted or sensitive scopes, and how long approval takes.
Include official policy pages AND developer forum or community threads (Stack Overflow, ${name}'s community forum, Reddit, GitHub issues) that report real review times or rejections.`,
    { wantDomain: false, max: 8, allowForums: true },
    signal,
  );
  yield* readAll(review.found);
  const forumCount = sources.filter((s) => s.type === "forum" || s.type === "community").length;
  yield { type: "log", message: `${sources.length} sources read (${forumCount} forum/community)`, level: "found" };
  if (sources.length < 2) {
    yield { type: "error", message: `Couldn't find enough readable documentation for "${name}". Try the provider's website instead.` };
    return;
  }
  yield* finishStage("review");

  // ── write ─────────────────────────────────────────────────────────────────
  yield { type: "stage", stage: "write", status: "running" };
  yield { type: "log", message: `Writing the guide with ${WRITER_MODEL} from ${sources.length} sources` };
  let draft: Draft;
  try {
    draft = await write(name, sources, signal);
  } catch (e) {
    yield { type: "error", message: `The writer model failed: ${errMsg(e)}` };
    return;
  }
  yield {
    type: "log",
    message: `Draft: ${draft.steps.length} steps, ${draft.useCases.length} use cases, ${draft.blockers.length} blockers`,
    level: "found",
  };
  normalizeDraft(draft);
  const long = overLimit(draft);
  if (long.length) {
    yield { type: "log", message: `Shortening ${long.length} field(s) over the character limits` };
    await shorten(draft, long, signal);
  }
  yield* finishStage("write");

  // ── verify ────────────────────────────────────────────────────────────────
  yield { type: "stage", stage: "verify", status: "running" };
  const byId = new Map(sources.map((s) => [s.id, s]));
  const facts = collectFacts(draft);
  let checked = 0;
  let downgraded = 0;
  for (const f of facts) {
    f.sourceIds = (f.sourceIds ?? []).filter((id) => byId.has(id));
    if (f.confidence === "inferred") {
      f.sourceIds = f.sourceIds ?? [];
      continue;
    }
    checked++;
    const supported = !!f.quote && f.sourceIds.some((id) => quoteFound(f.quote!, byId.get(id)!.page.text));
    if (!supported) {
      f.confidence = "inferred";
      downgraded++;
    } else {
      // A claim backed only by forum/community pages is "community", not "documented".
      const types = f.sourceIds.map((id) => byId.get(id)!.type);
      if (f.confidence === "documented" && types.every((t) => t === "forum" || t === "community")) f.confidence = "community";
    }
  }
  yield { type: "log", message: `Matched ${checked - downgraded} of ${checked} quotes against the pages` , level: "found" };
  if (downgraded) yield { type: "log", message: `Downgraded ${downgraded} unsupported claim(s) to inferred`, level: "warn" };

  const guide = assemble({ draft, name, slug, toolkit, catalog, sources, composioPage, checked, downgraded });
  yield* finishStage("verify");
  yield {
    type: "log",
    message: `Done in ${Math.round((Date.now() - started) / 1000)} s`,
    level: "found",
  };
  yield { type: "done", guide };
}

// ── Gemini calls ─────────────────────────────────────────────────────────────

async function search(
  task: string,
  opts: { wantDomain: boolean; max: number; allowForums?: boolean },
  signal?: AbortSignal,
): Promise<{ found: Found[]; domains: string[] }> {
  const res = await generateText({
    model: google(RESEARCH_MODEL),
    tools: { google_search: google.tools.googleSearch({}) },
    abortSignal: signal,
    maxRetries: 2,
    prompt: `${task}

Use Google Search. Then reply with ONLY these lines, nothing else:
${opts.wantDomain ? "DOMAINS: <the provider's official domain(s), comma separated, e.g. slack.com, api.slack.com>\n" : ""}URL | <official|forum|community> | <short title>
(one line per page, at most ${opts.max} lines, full https URLs copied exactly from the search results${opts.allowForums ? "" : ", official pages only"})`,
  });
  const found: Found[] = [];
  let domains: string[] = [];
  for (const line of res.text.split("\n")) {
    const d = line.match(/^\s*DOMAINS?:\s*(.+)$/i);
    if (d) {
      domains = d[1]
        .split(/[,\s]+/)
        .map((x) => x.replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "").trim())
        .filter((x) => /\./.test(x));
      continue;
    }
    const u = line.match(/https?:\/\/[^\s|)\]>"']+/);
    if (!u) continue;
    const hint = /\|\s*(official|forum|community)\s*\|/i.exec(line)?.[1]?.toLowerCase() as Found["hint"];
    found.push({ url: u[0].replace(/[.,;]+$/, ""), hint });
  }
  // Grounding results are redirect links; resolve them to the real page.
  const grounded = await Promise.all(
    (res.sources ?? [])
      .filter((s): s is Extract<typeof s, { sourceType: "url" }> => s.sourceType === "url")
      .slice(0, 8)
      .map((s) => resolveRedirect(s.url, signal)),
  );
  for (const g of grounded) if (g && !found.some((f) => key(f.url) === key(g))) found.push({ url: g });
  return { found: found.filter((f) => !/vertexaisearch|google\.com\/search|youtube\.com/.test(f.url)).slice(0, opts.max + 4), domains };
}

async function readWithGemini(url: string, signal?: AbortSignal): Promise<Page | null> {
  try {
    const res = await generateText({
      model: google(RESEARCH_MODEL),
      tools: { url_context: google.tools.urlContext({}) },
      abortSignal: signal,
      maxRetries: 1,
      prompt: `Open ${url}. Copy out VERBATIM (no paraphrasing, no summary) every passage about: creating/registering an OAuth app, redirect URIs, scopes or permissions, app review/verification/approval, partner programs, marketplace listing, rate limits, and timelines. Plain text. Start with a line "TITLE: <page title>". If you cannot open the page, reply exactly UNREADABLE.`,
    });
    const text = res.text.trim();
    if (!text || /^UNREADABLE/.test(text)) return null;
    const title = text.match(/^TITLE:\s*(.+)$/m)?.[1]?.trim() ?? hostOf(url);
    return { url, title, text: text.replace(/^TITLE:.*$/m, "").trim(), via: "gemini" };
  } catch {
    return null;
  }
}

const WRITER_RULES = `You write OAuth app setup guides for developers who must register their OWN OAuth app with a provider (instead of Composio's managed app) and get it approved so their users can connect it to an AI agent through Composio.

Rules:
- Use ONLY the numbered sources below. Cite them by id ("S1"). Never invent URLs, numbers, review times or scope names.
- confidence: "documented" if an official page states it, "community" if only a forum/community page states it, "inferred" for your own reasoning or when sources are silent. Never "tested".
- For every documented/community claim, set quote to 8–40 words copied EXACTLY, character for character, from the cited page. If you can't find a supporting passage to copy, mark the claim inferred with an empty quote.
- If a review time isn't published, say so in openQuestions and estimate with confidence "inferred".
- The reader builds an AI agent product: THEIR CUSTOMERS (not just themselves) must be able to connect. Every use case therefore includes whatever it takes for outside users to authorize (distribution settings, app review, verification, quota extension). Mark common = true for the 2–3 use cases most agent builders need.
- Ranges: "up to 6 weeks" means min 0 (or a sourced minimum), max 6. Never set min = max unless the source gives one exact number.
- Tiers: 1 = anyone can authorize right away; 2 = works for you/your workspace at once, others need distribution settings or a light review; 3 = verification of domain/brand/company or a security assessment before real users; 4 = partner program, contract, paid tier or case-by-case approval. Give each use case its own tier.
- Steps: 6–12 steps, in order, from "Register the app" through "Connect to Composio" (create a Composio custom auth config with the client ID and secret, redirect URI copied from Composio) to "Go live". Owner "you" for sign-in, terms, payments, DNS, secrets, legal; "agent" for reading/drafting; "agent+you" for form filling while signed in.
- At least 3 steps must be owner "agent" or "agent+you": e.g. mapping the agent's tools to minimal scopes, drafting the app name/description/privacy text, filling the registration form while the user is signed in, drafting review or verification answers. agentVsYou.agentCan must list what an AI agent can do here.
- Requirements are things to have ready before starting (accounts, plan, domain, policy URLs), not process steps.
- Write plainly and briefly. Respect every maxLength. No marketing language.`;

async function write(name: string, sources: ReadSource[], signal?: AbortSignal): Promise<Draft> {
  const budget = 320_000;
  const per = Math.floor(budget / sources.length);
  const docs = sources
    .map((s) => `=== [${s.id}] (${s.type}) ${s.page.title}\nURL: ${s.page.url}\n\n${s.page.text.slice(0, per)}`)
    .join("\n\n");
  const res = await generateText({
    model: google(WRITER_MODEL),
    output: Output.object({ schema: DraftSchema }),
    system: WRITER_RULES,
    abortSignal: signal,
    maxRetries: 2,
    prompt: `Write the guide for: ${name}\n\nSources:\n\n${docs}`,
  });
  return res.output as Draft;
}

/** The schema sent to Gemini carries no numeric/length constraints (too many states), so enforce counts here. */
function normalizeDraft(d: Draft) {
  const t = (n: number) => Math.min(4, Math.max(1, Math.round(Number(n) || 2)));
  d.useCases = d.useCases.slice(0, 4).map((u) => ({ ...u, tier: t(u.tier) }));
  d.keyPoints = d.keyPoints.slice(0, 5);
  d.agentVsYou.agentCan = d.agentVsYou.agentCan.slice(0, 5);
  d.agentVsYou.youMust = d.agentVsYou.youMust.slice(0, 5);
  d.requirements = d.requirements.slice(0, 8);
  d.steps = d.steps.slice(0, 14);
  d.scopes.items = d.scopes.items.slice(0, 10);
  d.blockers = d.blockers.slice(0, 6);
  // Every guide ends in Composio. Add the step if the model left it out.
  if (!d.steps.some((s) => /composio/i.test(s.title + s.phase))) {
    const goLive = d.steps.findIndex((s) => /go live|publish|review|quota|launch/i.test(s.phase));
    const step = {
      id: "",
      phase: "Connect to Composio",
      title: "Create a Composio custom auth config",
      owner: "you" as const,
      time: "5 min",
      detail: "Paste the client ID and secret into a new OAuth2 auth config and copy its id.",
      body: "In the Composio dashboard open **Auth Configs**, create one for this toolkit with OAuth2 and your own credentials, register the redirect URI it shows on your app, then pass the config id in `auth_configs`.",
      confidence: "inferred" as const,
      sourceIds: [],
      quote: "",
    };
    d.steps.splice(goLive >= 0 ? goLive : d.steps.length, 0, step);
  }
  // Ids must be unique; models sometimes repeat "s1".
  const uniq = <T extends { id: string }>(xs: T[], p: string) => xs.forEach((x, i) => (x.id = `${p}${i + 1}`));
  uniq(d.steps, "s");
  uniq(d.blockers, "b");
  uniq(d.requirements, "r");
  uniq(d.useCases, "u");
}

interface LongField {
  path: string;
  max: number;
  text: string;
  set: (v: string) => void;
}

function overLimit(d: Draft): LongField[] {
  const out: LongField[] = [];
  const chk = (path: string, max: number, get: () => string, set: (v: string) => void) => {
    const text = get();
    if (typeof text === "string" && text.length > max) out.push({ path, max, text, set });
  };
  chk("verdict", LIMITS.verdict, () => d.verdict, (v) => (d.verdict = v));
  d.keyPoints.forEach((_, i) => chk(`keyPoints.${i}`, LIMITS.keyPoint, () => d.keyPoints[i], (v) => (d.keyPoints[i] = v)));
  chk("tier.reason", LIMITS.tierReason, () => d.tier.reason.text, (v) => (d.tier.reason.text = v));
  for (const k of ["registration", "scope", "distribution", "listing"] as const)
    chk(`gates.${k}`, LIMITS.gateNote, () => d.gates[k].note, (v) => (d.gates[k].note = v));
  d.useCases.forEach((u) => chk(`useCase.${u.id}`, LIMITS.useCaseNote, () => u.note, (v) => (u.note = v)));
  d.requirements.forEach((r) => chk(`req.${r.id}`, LIMITS.requirementTitle, () => r.title, (v) => (r.title = v)));
  d.steps.forEach((s) => {
    chk(`step.${s.id}.title`, LIMITS.stepTitle, () => s.title, (v) => (s.title = v));
    chk(`step.${s.id}.detail`, LIMITS.stepDetail, () => s.detail, (v) => (s.detail = v));
  });
  d.blockers.forEach((b) => {
    chk(`blocker.${b.id}.title`, LIMITS.blocker, () => b.title, (v) => (b.title = v));
    chk(`blocker.${b.id}.fix`, LIMITS.fix, () => b.fix, (v) => (b.fix = v));
  });
  return out;
}

/** One cheap call to rewrite over-long fields; hard truncation as the last resort. */
async function shorten(d: Draft, long: LongField[], signal?: AbortSignal) {
  try {
    const res = await generateText({
      model: google(RESEARCH_MODEL),
      abortSignal: signal,
      maxRetries: 1,
      prompt: `Shorten each text to at most its max characters. Keep the meaning, plain words, no ellipsis.
Reply with JSON only: {"<path>": "<shortened>", ...}

${JSON.stringify(Object.fromEntries(long.map((l) => [l.path, { max: l.max, text: l.text }])), null, 1)}`,
    });
    const json = JSON.parse(res.text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    for (const l of long) if (typeof json[l.path] === "string") l.set(json[l.path]);
  } catch {
    /* fall through to truncation */
  }
  for (const l of overLimit(d)) l.set(clip(l.text, l.max));
}

// ── assembly ─────────────────────────────────────────────────────────────────

type ProvLike = { confidence: string; sourceIds: string[]; quote?: string };

function collectFacts(node: unknown, out: ProvLike[] = []): ProvLike[] {
  if (Array.isArray(node)) node.forEach((n) => collectFacts(n, out));
  else if (node && typeof node === "object") {
    if ("confidence" in node) out.push(node as ProvLike);
    for (const v of Object.values(node)) collectFacts(v, out);
  }
  return out;
}

function assemble(a: {
  draft: Draft;
  name: string;
  slug: string;
  toolkit: string;
  catalog?: (typeof CATALOG)[number];
  sources: ReadSource[];
  composioPage?: ReadSource;
  checked: number;
  downgraded: number;
}): Guide {
  const { draft: d, name, slug, toolkit, catalog } = a;
  const today = new Date().toISOString().slice(0, 10);
  const used = new Set(collectFacts(d).flatMap((f) => f.sourceIds));

  // Composio managed-auth status: the catalog (read from Composio's managed-auth directory) or the toolkit page.
  const cp = a.composioPage;
  const managedText = cp?.page.text.toLowerCase() ?? "";
  const managedAuth: Guide["composio"]["managedAuth"] = catalog
    ? catalog.managed
      ? "available"
      : "not-available"
    : /composio-managed (oauth|auth)[^.]{0,20}\bavailable/.test(managedText) && !/composio-managed (oauth|auth)[^.]{0,20}not available/.test(managedText)
      ? "available"
      : "unknown";
  if (cp) used.add(cp.id);
  const composioNote = {
    text:
      managedAuth === "available"
        ? `Composio offers a managed ${name} app, so you can start without this guide. Register your own for your name on the consent screen, your own scopes and rate limits.`
        : managedAuth === "not-available"
          ? `Composio has no managed ${name} app, so you need your own OAuth app and a custom auth config.`
          : `We couldn't confirm whether Composio offers a managed ${name} app. Check the toolkit page before you start.`,
    confidence: (catalog || cp ? "documented" : "inferred") as "documented" | "inferred",
    sourceIds: cp ? [cp.id] : [],
  };

  const sources: Source[] = a.sources
    .filter((s) => used.has(s.id))
    .map((s) => ({
      id: s.id,
      url: s.page.url,
      title: truncate(s.page.title, 90),
      type: s.type,
      publisher: publisherOf(s.page.url, s.type),
      fetchedAt: today,
    }));
  // Catalog managed status came from Composio's directory.
  if (catalog && !cp) {
    sources.push({ id: "composio-managed", url: "https://docs.composio.dev/toolkits/managed-auth", title: "Managed OAuth apps", type: "vendor", publisher: "Composio Docs", fetchedAt: "2026-12-06" });
    composioNote.sourceIds = ["composio-managed"];
  }

  const common = d.useCases.filter((u) => u.common);
  const level = Math.max(...(common.length ? common : d.useCases).map((u) => u.tier)) as Tier;
  const strip = <T extends { quote?: string }>(o: T) => {
    const { quote: _q, ...rest } = o;
    return rest;
  };
  const keepQuote = <T extends ProvLike & { text: string }>(f: T) => ({
    text: f.text,
    confidence: f.confidence as Guide["tier"]["reason"]["confidence"],
    sourceIds: f.sourceIds,
    ...(f.quote && f.confidence !== "inferred" ? { quote: f.quote } : {}),
  });
  const timeEst = (t: Draft["time"]["activeEffort"]) => ({ ...strip(t), min: Math.max(0, t.min), max: Math.max(t.min, t.max) });

  const openQuestions = [...d.openQuestions];
  if (a.downgraded) openQuestions.push(`${a.downgraded} claim(s) couldn't be matched to a quote in their source and are marked inferred.`);

  return {
    schemaVersion: 2,
    slug,
    name,
    website: d.website || catalog?.website || "",
    developerPortal: d.developerPortal,
    logo: { simpleIcons: catalog?.simpleIcons ?? null, color: "#3a3a3a" },
    category: catalog?.category ?? d.category,
    verdict: d.verdict,
    keyPoints: d.keyPoints,
    overview: d.overview,
    composio: { toolkitSlug: toolkit, managedAuth, note: composioNote, docsUrl: cp?.page.url ?? "https://docs.composio.dev/toolkits/managed-auth" },
    tier: { level, reason: keepQuote(d.tier.reason) },
    gates: {
      registration: strip(d.gates.registration),
      scope: strip(d.gates.scope),
      distribution: strip(d.gates.distribution),
      listing: strip(d.gates.listing),
    },
    useCases: d.useCases.map((u) => ({ ...strip(u), tier: u.tier as Tier, note: u.note || undefined })),
    time: {
      activeEffort: timeEst(d.time.activeEffort),
      approvalWait: timeEst(d.time.approvalWait),
      canTestBeforeApproval: keepQuote(d.time.canTestBeforeApproval),
    },
    agentVsYou: { agentCan: d.agentVsYou.agentCan.map(keepQuote), youMust: d.agentVsYou.youMust.map(keepQuote) },
    requirements: d.requirements.map(strip),
    steps: d.steps.map(strip),
    scopes: { summary: d.scopes.summary, items: d.scopes.items.map(strip) },
    blockers: d.blockers.map(strip),
    nextSteps: {
      headline: "Paste the client ID and secret into a Composio custom auth config, then pass its id in `auth_configs`.",
      summary: `Once you have a client ID and secret, create a ${name} auth config in Composio that uses your own credentials and pass its id to your sessions.`,
      actions: [
        `In the Composio dashboard, open Auth Configs, click Create, select the \`${toolkit}\` toolkit and choose OAuth2.`,
        `Copy the redirect URI the dashboard shows and register it on your ${name} app.`,
        "Turn on your own developer credentials and paste the client ID and client secret.",
        "Click Create Auth Config and copy the auth config id (for example `ac_1234abcd`).",
        `Pass the id in \`auth_configs\` keyed by \`${toolkit}\` when you create a session.`,
      ],
      code: {
        language: "python",
        value: `from composio import Composio\n\ncomposio = Composio()\nsession = composio.create(\n    user_id="user_123",\n    auth_configs={"${toolkit}": "ac_your_${toolkit}_config"},\n)`,
      },
    },
    verification: {
      tested: [],
      documented: collectFacts(d)
        .filter((f): f is ProvLike & { text: string } => f.confidence === "documented" && "text" in f && typeof (f as { text?: unknown }).text === "string")
        .slice(0, 6)
        .map((f) => f.text),
    },
    openQuestions,
    sources,
    lastVerified: today,
    origin: "generated",
  } as Guide;
}

// ── helpers ──────────────────────────────────────────────────────────────────

async function resolveRedirect(url: string, signal?: AbortSignal): Promise<string | null> {
  if (!/vertexaisearch\.cloud\.google\.com|grounding-api-redirect/.test(url)) return url;
  try {
    const res = await fetch(url, { redirect: "manual", signal });
    return res.headers.get("location");
  } catch {
    return null;
  }
}

function classify(url: string, domains: string[], hint?: Found["hint"]): Source["type"] {
  const host = hostOf(url);
  if (/(^|\.)composio\.dev$/.test(host)) return "vendor";
  if (domains.some((d) => host === d || host.endsWith("." + d) || d.endsWith("." + host))) {
    return /^(community|forum|forums|discuss|devforum|devcommunity)\./.test(host) ? "forum" : "official";
  }
  if (/stackoverflow\.com|stackexchange\.com|reddit\.com|news\.ycombinator\.com/.test(host)) return "forum";
  if (/^(community|forum|forums|discuss|devforum|devcommunity)\./.test(host)) return "forum";
  if (host === "github.com" && /\/(issues|discussions)\//.test(url)) return "forum";
  if (hint === "official" && domains.length === 0) return "official";
  return "community";
}

function publisherOf(url: string, type: Source["type"]) {
  const host = hostOf(url);
  if (type === "vendor" && host.endsWith("composio.dev")) return "Composio Docs";
  if (host.includes("stackoverflow")) return "Stack Overflow";
  if (host.includes("reddit")) return "Reddit";
  return host;
}

function hostOf(u: string) {
  try {
    return new URL(u.startsWith("http") ? u : `https://${u}`).host.replace(/^www\./, "");
  } catch {
    return u;
  }
}
const key = (u: string) => u.replace(/#.*$/, "").replace(/\/+$/, "").replace(/^https?:\/\/(www\.)?/, "").toLowerCase();
const truncate = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
function clip(s: string, max: number) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:\s]+$/, "") + "…";
}
function errMsg(e: unknown) {
  return e instanceof Error ? e.message.slice(0, 200) : String(e).slice(0, 200);
}
