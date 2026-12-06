import type { Guide } from "../guide";
import type { GenerationEvent, GenerationRequest, StageId } from "./types";

/** Total simulated run time. A real agent run is expected to take 2–3 minutes. */
export const MOCK_DURATION_S = 42;

export function parseQuery(req: GenerationRequest) {
  const raw = req.query.trim();
  let host: string | null = null;
  const candidate = req.website || (/\.[a-z]{2,}/i.test(raw) ? raw : "");
  if (candidate) {
    try {
      host = new URL(candidate.startsWith("http") ? candidate : `https://${candidate}`).host.replace(/^www\./, "");
    } catch {
      host = null;
    }
  }
  const isUrlQuery = /\.[a-z]{2,}/i.test(raw) && !raw.includes(" ");
  const base = isUrlQuery && host ? host.split(".").slice(-2, -1)[0] : raw;
  const name = isUrlQuery ? base.charAt(0).toUpperCase() + base.slice(1) : raw;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const domain = host ?? `${slug.replace(/-/g, "")}.com`;
  return { name, slug: slug || "app", domain };
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

/** Simulates an agent run with the same event stream a real one would produce. */
export async function* mockGenerate(req: GenerationRequest, signal?: AbortSignal): AsyncGenerator<GenerationEvent> {
  const { name, slug, domain } = parseQuery(req);
  const dev = `developers.${domain}`;
  const plan: { stage: StageId; seconds: number; logs: { message: string; url?: string; level?: "info" | "found" | "warn" }[] }[] = [
    {
      stage: "discover",
      seconds: 7,
      logs: [
        { message: `Searching for ${name} developer documentation` },
        { message: `Found developer portal`, url: `https://${dev}`, level: "found" },
        { message: `Found OAuth 2.0 overview`, url: `https://${dev}/docs/oauth`, level: "found" },
      ],
    },
    {
      stage: "read",
      seconds: 10,
      logs: [
        { message: "Reading app registration flow" },
        { message: "Redirect URIs must be HTTPS and match exactly", level: "found" },
        { message: "Reading scope reference (scopes listed per API)" },
        { message: "Token lifetime not stated on this page", level: "warn" },
      ],
    },
    {
      stage: "review",
      seconds: 9,
      logs: [
        { message: "Looking for app review, verification or marketplace requirements" },
        { message: "Marketplace listing appears to be separate from API access", level: "found" },
        { message: "No published review turnaround time", level: "warn" },
      ],
    },
    {
      stage: "write",
      seconds: 9,
      logs: [
        { message: "Assigning owners to 7 steps (agent / you)" },
        { message: "Estimating effort and approval wait" },
        { message: "Drafting blockers from docs and forum threads" },
      ],
    },
    {
      stage: "verify",
      seconds: 7,
      logs: [
        { message: "Re-reading 4 sources against 19 claims" },
        { message: "Downgraded 19 claims to inferred: demo mode has no live research", level: "warn" },
      ],
    },
  ];

  const total = plan.reduce((a, p) => a + p.seconds, 0);
  yield { type: "started", id: `mock_${Date.now().toString(36)}`, slug, name, etaSeconds: total };

  let elapsed = 0;
  for (const p of plan) {
    yield { type: "stage", stage: p.stage, status: "running" };
    const per = (p.seconds * 1000) / (p.logs.length + 1);
    for (const l of p.logs) {
      await sleep(per, signal);
      yield { type: "log", ...l };
    }
    await sleep(per, signal);
    elapsed += p.seconds;
    yield { type: "eta", secondsRemaining: Math.max(0, total - elapsed) };
    yield { type: "stage", stage: p.stage, status: "done" };
  }

  yield { type: "done", guide: mockGuide(name, slug, domain) };
}

/** Placeholder guide in schema v2. Every fact is "inferred" because nothing was researched. */
export function mockGuide(name: string, slug: string, domain: string): Guide {
  const today = new Date().toISOString().slice(0, 10);
  const portal = `https://developers.${domain}`;
  const toolkit = slug.replace(/-/g, "_");
  const inf = (text: string) => ({ text, confidence: "inferred" as const, sourceIds: [] as string[] });
  const gate = (status: "open" | "review" | "gated" | "n/a", note: string) => ({ status, note, confidence: "inferred" as const, sourceIds: [] as string[] });
  const step = (id: string, phase: string, title: string, owner: "agent" | "you" | "agent+you", time: string, detail: string, extra: object = {}) => ({
    id,
    phase,
    title,
    owner,
    time,
    detail,
    body: detail,
    confidence: "inferred" as const,
    sourceIds: [] as string[],
    ...extra,
  });
  return {
    schemaVersion: 2,
    slug,
    name,
    website: `https://${domain}`,
    developerPortal: portal,
    logo: { simpleIcons: null, color: "#3a3a3a" },
    category: "Unclassified",
    verdict: `Placeholder: register an app in ${name}'s developer portal, test with your own account, then check review rules.`,
    keyPoints: [
      "Demo output: nothing on this page was researched.",
      `Most providers let you test with your own ${name} account before any review.`,
      "The connected agent will replace these points with cited findings.",
    ],
    overview: `This is demo output from a template, not research. A connected agent will read ${name}'s developer docs and replace every section with cited findings.`,
    composio: {
      toolkitSlug: toolkit,
      managedAuth: "unknown",
      note: inf(`Check Composio's managed OAuth directory for ${name}. Without a managed app you need your own.`),
      docsUrl: "https://docs.composio.dev/toolkits/managed-auth",
    },
    tier: { level: 2, reason: inf("Placeholder: most providers allow testing at once and review apps before broad use.") },
    gates: {
      registration: gate("open", "Usually self-serve from the developer portal."),
      scope: gate("review", "Sensitive scopes often need review. Not researched."),
      distribution: gate("review", "Public use may need approval. Not researched."),
      listing: gate("n/a", "Unknown whether a marketplace exists."),
    },
    useCases: [
      {
        id: "basic",
        name: "Read and write your own data",
        scopes: [],
        tier: 2,
        approvalWait: { min: 0, max: 2, unit: "weeks" },
        note: "Placeholder until the agent maps scopes to use cases.",
        common: true,
        confidence: "inferred",
        sourceIds: [],
      },
    ],
    time: {
      activeEffort: { min: 30, max: 90, unit: "minutes", confidence: "inferred", sourceIds: [], note: "Typical for self-serve registration." },
      approvalWait: { min: 0, max: 2, unit: "weeks", confidence: "inferred", sourceIds: [], note: "Unknown until the review policy is researched." },
      canTestBeforeApproval: inf("Usually yes, with your own account or a developer workspace."),
    },
    agentVsYou: {
      agentCan: [inf("Find the developer portal, OAuth docs and scope reference."), inf("Draft the app name, description and privacy text.")],
      youMust: [inf(`Sign in to ${name} with an account that can create apps.`), inf("Copy the client secret into Composio yourself.")],
    },
    requirements: [
      { id: "account", title: `A ${name} account that can create apps`, detail: "Some providers require an admin or a paid plan.", when: "always", confidence: "inferred", sourceIds: [] },
      { id: "privacy", title: "Public privacy policy URL", detail: "Commonly required before other users can authorize.", when: "before-other-users", confidence: "inferred", sourceIds: [] },
    ],
    steps: [
      step("s1", "Register the app", "Open the developer portal", "you", "2 min", `Sign in at ${portal}.`),
      step("s2", "Register the app", "Create an OAuth app", "agent+you", "10 min", "Create an app using OAuth 2.0 authorization code.", { agentNote: "Can fill the form while you're signed in." }),
      step("s3", "Register the app", "Add the Composio redirect URI", "agent+you", "2 min", "Copy the redirect URI from your Composio auth config exactly.", {
        values: [{ label: "Redirect URI", value: "<from your Composio auth config>" }],
      }),
      step("s4", "Configure", "Choose minimal scopes", "agent", "10 min", "Pick the smallest set of scopes your agent's tools need."),
      step("s5", "Connect to Composio", "Create a custom auth config", "you", "5 min", "Paste the client ID and secret into a new Composio auth config."),
      step("s6", "Go live", "Test with your own account", "you", "10 min", "Connect your own account through Composio and run one read action."),
      step("s7", "Go live", "Check distribution rules", "agent", "15 min", "Find out whether other users can authorize before a review."),
    ],
    scopes: { summary: "Not researched in demo mode.", items: [] },
    blockers: [
      {
        id: "b1",
        title: "Redirect URI mismatch",
        fix: "Copy the Composio redirect URI again and paste it exactly.",
        symptom: "The provider rejects the authorization request with a redirect error.",
        severity: "common",
        confidence: "inferred",
        sourceIds: [],
      },
    ],
    nextSteps: {
      headline: "Paste the client ID and secret into a Composio custom auth config, then pass its id in `auth_configs`.",
      summary: "Once you have a client ID and secret, create a custom auth config in Composio and pass its id in your session.",
      actions: [
        "In the Composio dashboard, create an auth config for the toolkit and choose OAuth2.",
        "Paste the client ID and client secret, then click Create Auth Config.",
        "Copy the auth config id (like `ac_1234abcd`) and pass it in `auth_configs`.",
      ],
      code: {
        language: "python",
        value: `from composio import Composio\ncomposio = Composio()\nsession = composio.create(\n    user_id="user_123",\n    auth_configs={"${toolkit}": "ac_your_config"},\n)`,
      },
    },
    verification: { tested: [], documented: [] },
    openQuestions: ["Everything on this page. It was produced by a template in demo mode, not by research."],
    sources: [],
    lastVerified: today,
    origin: "generated",
  };
}
