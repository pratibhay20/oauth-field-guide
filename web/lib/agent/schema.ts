import { z } from "zod";
import { LIMITS } from "../guide";

/**
 * What the writer model returns. It mirrors `Guide` (schema v2) minus the fields the
 * pipeline owns: slug, name, logo, sources, composio, nextSteps, verification, dates.
 *
 * Every claim-like object carries `confidence`, `sourceIds` (ids like "S3" from the
 * source list in the prompt) and an optional verbatim `quote`, which the verify stage
 * checks against the fetched page.
 */
const conf = z.enum(["documented", "community", "inferred"]).describe(
  "documented = stated on an official provider page in the list; community = stated on a forum/community page in the list; inferred = your reasoning or not stated anywhere. Never 'tested'.",
);
const ids = z.array(z.string()).describe('Ids from the source list, e.g. ["S2","S5"]. Empty only when inferred.');
const quote = z
  .string()
  .describe("For documented/community: a short span (8–40 words) copied VERBATIM from one cited page that supports the claim. Empty string when inferred.");

const prov = { confidence: conf, sourceIds: ids, quote };

const fact = (max?: number) => z.object({ text: max ? z.string().describe(`At most ${max} characters.`) : z.string(), ...prov });
const unit = z.enum(["minutes", "hours", "days", "weeks"]);
const range = z.object({ min: z.number(), max: z.number(), unit });
const tier = z.number().describe("Integer 1–4: 1 no approval needed, 2 approval to go public, 3 verification required (domain/brand/company/security assessment), 4 partner access/contract/paid tier/case-by-case approval");
const gate = z.object({
  status: z.enum(["open", "review", "gated", "n/a"]).describe("open = self-serve, review = provider reviews before it applies, gated = partner/contract/case-by-case, n/a = doesn't exist for this provider"),
  note: z.string().describe(`At most ${LIMITS.gateNote} characters.`),
  ...prov,
});

export const DraftSchema = z.object({
  website: z.string().describe("Provider's main website URL"),
  developerPortal: z.string().describe("URL where developers create/register OAuth apps"),
  category: z.string().describe("One or two words, e.g. CRM, Email, Social, Developer tools"),
  verdict: z.string().describe(`At most ${LIMITS.verdict} characters. ` + "One plain sentence: how hard, and what gates you."),
  keyPoints: z.array(z.string().describe(`At most ${LIMITS.keyPoint} characters.`)).describe("3–5 must-know points, each one short sentence. 3–5 items."),
  overview: z.string().describe("2–3 sentences for the web page."),
  tier: z.object({ reason: fact(LIMITS.tierReason) }),
  gates: z.object({ registration: gate, scope: gate, distribution: gate, listing: gate }),
  useCases: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().describe('What an agent builder wants to do, e.g. "Read and send email"'),
        scopes: z.array(z.string()),
        tier,
        approvalWait: range,
        note: z.string().describe(`At most ${LIMITS.useCaseNote} characters.`),
        common: z.boolean().describe("Is this what most agent builders need?"),
        ...prov,
      }),
    ).describe("2–4 items."),
  time: z.object({
    activeEffort: range.extend({ note: z.string(), ...prov }).describe("Hands-on time for the developer, excluding waiting."),
    approvalWait: range.extend({ note: z.string(), ...prov }).describe("Calendar time waiting on the provider for the hardest common use case. 0 if none."),
    canTestBeforeApproval: fact().describe('Start the text with "Yes" or "No".'),
  }),
  agentVsYou: z.object({
    agentCan: z.array(fact()).describe("2–5 items."),
    youMust: z.array(fact()).describe("2–5 items."),
  }),
  requirements: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().describe(`At most ${LIMITS.requirementTitle} characters.`),
        detail: z.string(),
        when: z.enum(["always", "before-other-users", "sensitive-scopes", "publishing", "conditional"]),
        ...prov,
      }),
    ).describe("2–8 items."),
  steps: z
    .array(
      z.object({
        id: z.string(),
        phase: z.string().describe('Group heading, e.g. "Register the app", "Configure", "Connect to Composio", "Go live"'),
        title: z.string().describe(`At most ${LIMITS.stepTitle} characters.`),
        owner: z.enum(["agent", "you", "agent+you"]).describe("you = sign-in, 2FA, terms, payments, DNS, secrets, legal; agent = reading/drafting; agent+you = form filling while signed in"),
        time: z.string().describe('Short, e.g. "5 min", "1–2 wk (waiting)"'),
        detail: z.string().describe(`At most ${LIMITS.stepDetail} characters. ` + "One-line summary."),
        body: z.string().describe("Full explanation; inline `code` and **bold** allowed."),
        ...prov,
      }),
    ).describe("5–14 items."),
  scopes: z.object({
    summary: z.string(),
    items: z
      .array(
        z.object({
          scope: z.string(),
          grants: z.string(),
          sensitivity: z.enum(["basic", "sensitive", "restricted", "n/a"]),
          needsReview: z.boolean().describe("Does requesting this scope trigger a provider review or verification?"),
          ...prov,
        }),
      ).describe("At most 10 items."),
  }),
  blockers: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().describe(`At most ${LIMITS.blocker} characters.`),
        fix: z.string().describe(`At most ${LIMITS.fix} characters.`),
        symptom: z.string(),
        severity: z.enum(["gotcha", "common", "hard-stop"]),
        ...prov,
      }),
    ).describe("2–6 items."),
  openQuestions: z.array(z.string()).describe("What the sources did not answer (e.g. review turnaround not published)."),
});

export type Draft = z.infer<typeof DraftSchema>;
