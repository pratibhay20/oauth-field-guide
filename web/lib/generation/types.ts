import type { Guide } from "../guide";

/**
 * The contract between the request page and whatever produces a guide.
 *
 * Today `mockGenerate` yields these events on a timer. Later, a real agent behind
 * `POST /api/generate` streams the same events as Server-Sent Events, and
 * `generateGuide` in ./index.ts switches to reading that stream. The UI only
 * consumes `GenerationEvent`s, so it doesn't change.
 */
export interface GenerationRequest {
  /** What the user typed: an app name or a website. */
  query: string;
  /** Optional website when known (e.g. from the library catalog). */
  website?: string;
}

export type StageId = "discover" | "read" | "review" | "write" | "verify";

export const STAGES: { id: StageId; label: string; detail: string }[] = [
  { id: "discover", label: "Finding developer docs", detail: "Locating the provider's developer portal and OAuth documentation." },
  { id: "read", label: "Reading OAuth setup pages", detail: "App registration, redirect URIs, scopes, token lifetimes." },
  { id: "review", label: "Checking review and verification requirements", detail: "App review, verification, security assessments, partner programs." },
  { id: "write", label: "Writing the guide", detail: "Steps, owners, time estimates, blockers." },
  { id: "verify", label: "Verifying sources", detail: "Re-reading each source; downgrading claims it doesn't support." },
];

export type GenerationEvent =
  | { type: "started"; id: string; slug: string; name: string; etaSeconds: number }
  | { type: "stage"; stage: StageId; status: "running" | "done" }
  | { type: "log"; message: string; url?: string; level?: "info" | "found" | "warn" }
  | { type: "eta"; secondsRemaining: number }
  /** `url` is set when the guide was saved and has a permanent page. */
  | { type: "done"; guide: Guide; url?: string }
  | { type: "error"; message: string };
