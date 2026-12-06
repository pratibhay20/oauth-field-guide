/**
 * Guide schema, version 2.
 *
 * Library guides (web/data/guides/*.json) and agent-generated guides share exactly
 * this shape, so the same web page and PDF renderer work for both. A research agent
 * should emit JSON that passes `npm run validate` (scripts/validate-guides.mjs),
 * which enforces the LIMITS below.
 *
 * Design rule: short fields (titles, `detail`, blocker `title`/`fix`, gate notes) are
 * what the PDF prints. Long fields (`body`, `actions`, `symptom`, `fixDetail`) are web-only.
 */

/** How we know a fact is true. */
export type Confidence =
  /** An agent or person actually performed this and observed the result. */
  | "tested"
  /** Stated in official provider or Composio documentation. */
  | "documented"
  /** Reported by developers in forums, issue trackers or third-party write-ups. */
  | "community"
  /** Our reasoning from indirect evidence or docs silence. Check before relying on it. */
  | "inferred";

/** Who performs a step. */
export type Owner = "agent" | "you" | "agent+you";

/**
 * Difficulty tier: who has to approve you before real users can connect.
 * 1 No approval needed · 2 Approval to go public · 3 Verification required · 4 Partner access required.
 * Tier is set per use case; the app-level tier is the hardest common use case.
 */
export type Tier = 1 | 2 | 3 | 4;

export type TimeUnit = "minutes" | "hours" | "days" | "weeks";

export interface Range {
  min: number;
  max: number;
  unit: TimeUnit;
}

export type SourceIds = string[];

/** Every claim is a fact object with provenance. */
export interface Fact {
  text: string;
  confidence: Confidence;
  /** Ids from `Guide.sources`. May be empty only for "inferred". */
  sourceIds: SourceIds;
  /** Optional short verbatim quote from the source supporting the text. */
  quote?: string;
}

export interface Source {
  id: string; // short, e.g. "gh-create-oauth-app"
  url: string;
  title: string;
  type: "official" | "forum" | "community" | "vendor";
  publisher: string; // e.g. "GitHub Docs", "Composio Docs"
  fetchedAt: string; // ISO date
}

export interface TimeEstimate extends Range {
  confidence: Confidence;
  sourceIds: SourceIds;
  /** What the number covers (web only). */
  note: string;
}

/** A gate between you and real users. */
export interface Gate {
  status: "open" | "review" | "gated" | "n/a";
  note: string; // <= LIMITS.gateNote
  confidence: Confidence;
  sourceIds: SourceIds;
}

export interface UseCase {
  id: string;
  name: string; // e.g. "Send email only"
  scopes: string[];
  tier: Tier;
  approvalWait: Range;
  note?: string; // <= LIMITS.useCaseNote
  /** Is this what most agent builders need? The app tier is the hardest common use case. */
  common: boolean;
  confidence: Confidence;
  sourceIds: SourceIds;
}

export interface Requirement {
  id: string;
  title: string; // <= LIMITS.requirementTitle; PDF "You'll need" shows the first 6
  detail: string; // web only
  when: "always" | "before-other-users" | "sensitive-scopes" | "publishing" | "conditional";
  confidence: Confidence;
  sourceIds: SourceIds;
}

export interface Step {
  id: string;
  /** Group heading; steps render grouped by phase in order. */
  phase: string;
  title: string; // <= LIMITS.stepTitle
  owner: Owner;
  /** Short estimate, e.g. "5 min", "1–6 wk (waiting)". */
  time: string;
  /** One-line summary shown on the web; the PDF omits it. <= LIMITS.stepDetail */
  detail: string;
  /** Full explanation (web only). Inline `code` and **bold** allowed. */
  body: string;
  actions?: string[];
  values?: { label: string; value: string }[];
  agentNote?: string;
  confidence: Confidence;
  sourceIds: SourceIds;
}

export interface Scope {
  scope: string;
  grants: string;
  sensitivity: "basic" | "sensitive" | "restricted" | "n/a";
  /** Does requesting this scope trigger a provider review or verification? */
  needsReview: boolean;
  note?: string;
  confidence: Confidence;
  sourceIds: SourceIds;
}

export interface Blocker {
  id: string;
  title: string; // <= LIMITS.blocker
  fix: string; // <= LIMITS.fix
  /** What the developer sees (web only). */
  symptom: string;
  /** Longer fix explanation (web only). */
  fixDetail?: string;
  severity: "gotcha" | "common" | "hard-stop";
  confidence: Confidence;
  sourceIds: SourceIds;
}

export interface Guide {
  schemaVersion: 2;
  slug: string;
  name: string;
  website: string;
  developerPortal: string;
  logo: { simpleIcons: string | null; color?: string };
  category: string;
  /** One-line verdict shown on cards. <= LIMITS.verdict */
  verdict: string;
  /** 3–5 must-know points. Each <= LIMITS.keyPoint */
  keyPoints: string[];
  overview: string;

  composio: {
    toolkitSlug: string;
    managedAuth: "available" | "not-available" | "unknown";
    note: Fact;
    docsUrl: string;
  };

  /** App-level tier = hardest common use case. reason.text <= LIMITS.tierReason */
  tier: { level: Tier; reason: Fact };

  gates: {
    registration: Gate;
    scope: Gate;
    distribution: Gate;
    listing: Gate;
  };

  useCases: UseCase[];

  time: {
    activeEffort: TimeEstimate;
    approvalWait: TimeEstimate;
    canTestBeforeApproval: Fact;
  };

  agentVsYou: { agentCan: Fact[]; youMust: Fact[] };

  requirements: Requirement[];
  steps: Step[];
  scopes: { summary: string; items: Scope[] };
  blockers: Blocker[];

  nextSteps: {
    /** Single "Next step" line for the PDF. <= LIMITS.nextStep */
    headline: string;
    summary: string;
    actions: string[];
    code?: { language: "python" | "typescript" | "bash"; value: string };
  };

  verification: {
    tested: string[];
    documented: string[];
  };

  /** Things the research couldn't confirm. Shown with a ❓ marker. */
  openQuestions: string[];

  sources: Source[];
  lastVerified: string;
  origin: "library" | "generated";
}

/** Character limits, enforced by scripts/validate-guides.mjs. */
export const LIMITS = {
  verdict: 140,
  keyPoint: 120,
  tierReason: 120,
  stepTitle: 60,
  stepDetail: 140,
  blocker: 80,
  fix: 100,
  gateNote: 100,
  useCaseNote: 100,
  requirementTitle: 60,
  nextStep: 120,
} as const;

/** Difficulty tier names. */
export const TIER_LABEL: Record<Tier, string> = {
  1: "No approval needed",
  2: "Approval to go public",
  3: "Verification required",
  4: "Partner access required",
};

/** One-sentence plain explanation of each tier. */
export const TIER_HELP: Record<Tier, string> = {
  1: "Create the app and any user can connect right away. The provider doesn't review it.",
  2: "Works in your own account at once. The provider reviews it only before a public listing.",
  3: "Before the public can connect, the provider verifies your app, and may require a paid security audit.",
  4: "The APIs you need sit behind a partner program you apply to. Approval is at the provider's discretion.",
};

export const GATE_LABEL: Record<keyof Guide["gates"], string> = {
  registration: "Register the app",
  scope: "Request the scopes",
  distribution: "Let other users connect",
  listing: "Marketplace listing",
};

const UNIT_SHORT: Record<TimeUnit, string> = { minutes: "min", hours: "h", days: "d", weeks: "wk" };

export function formatRange(r: Range): string {
  if (r.max === 0) return "None";
  const u = UNIT_SHORT[r.unit];
  return r.min === r.max ? `${r.min} ${u}` : `${r.min}–${r.max} ${u}`;
}

const MINUTES: Record<TimeUnit, number> = { minutes: 1, hours: 60, days: 1440, weeks: 10080 };

export function toMinutes(n: number, unit: TimeUnit) {
  return n * MINUTES[unit];
}

/** Upper bound in minutes, for sorting. */
export function rangeMaxMinutes(r: Range): number {
  return toMinutes(r.max, r.unit);
}
