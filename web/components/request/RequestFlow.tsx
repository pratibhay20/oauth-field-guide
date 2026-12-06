"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DRAFT_KEY, generateGuide, STAGES, type GenerationEvent, type StageId } from "@/lib/generation";
import type { Guide } from "@/lib/guide";
import { Mush, MushStage } from "../Mush";
import { ArrowRight, btn, cx, Eyebrow, MonoLabel } from "../ui";

type StageStatus = "pending" | "running" | "done";
type LogLine = { t: number; message: string; url?: string; level?: "info" | "found" | "warn" };

const SUGGESTIONS = ["Zoho CRM", "Calendly", "Shopify", "salesforce.com", "Pipedrive"];

export function RequestFlow() {
  const params = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(params?.get("app") ?? "");
  const website = params?.get("website") ?? undefined;

  const [phase, setPhase] = useState<"idle" | "running" | "done" | "error">("idle");
  const [name, setName] = useState("");
  const [stages, setStages] = useState<Record<StageId, StageStatus>>(initialStages());
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [eta, setEta] = useState(0);
  const [etaTotal, setEtaTotal] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [guide, setGuide] = useState<Guide | null>(null);
  /** Permanent page when the server saved the guide; otherwise the tab-only draft. */
  const [guideUrl, setGuideUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [redirectIn, setRedirectIn] = useState<number | null>(null);
  const startRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // ETA ticks down locally every second; "eta" events from the generator correct it.
  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => {
      setEta((e) => Math.max(0, e - 1));
      setElapsed((Date.now() - startRef.current) / 1000);
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [logs]);

  // Redirect countdown once done.
  useEffect(() => {
    if (redirectIn === null || !guide) return;
    if (redirectIn <= 0) {
      router.push(guideUrl ?? `/drafts/${guide.slug}`);
      return;
    }
    const id = setTimeout(() => setRedirectIn((n) => (n === null ? null : n - 1)), 1000);
    return () => clearTimeout(id);
  }, [redirectIn, guide, guideUrl, router]);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function start(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setPhase("running");
    setStages(initialStages());
    setLogs([]);
    setGuide(null);
    setGuideUrl(null);
    setError("");
    setRedirectIn(null);
    startRef.current = Date.now();
    setElapsed(0);
    try {
      for await (const ev of generateGuide({ query: trimmed, website }, ac.signal)) handle(ev);
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setError((e as Error).message);
        setPhase("error");
      }
    }
  }

  function handle(ev: GenerationEvent) {
    const t = (Date.now() - startRef.current) / 1000;
    switch (ev.type) {
      case "started":
        setName(ev.name);
        setEta(ev.etaSeconds);
        setEtaTotal(ev.etaSeconds);
        setLogs([{ t, message: `Started run ${ev.id} for “${ev.name}”` }]);
        break;
      case "stage":
        setStages((s) => ({ ...s, [ev.stage]: ev.status }));
        break;
      case "log":
        setLogs((l) => [...l, { t, message: ev.message, url: ev.url, level: ev.level }]);
        break;
      case "eta":
        setEta(ev.secondsRemaining);
        break;
      case "done":
        try {
          sessionStorage.setItem(DRAFT_KEY(ev.guide.slug), JSON.stringify(ev.guide));
        } catch {
          /* storage unavailable: the guide can't be reopened after navigation */
        }
        setGuide(ev.guide);
        setGuideUrl(ev.url ?? null);
        setEta(0);
        {
          const c = countConfidence(ev.guide);
          setLogs((l) => [
            ...l,
            { t, message: `Guide written. ${c.documented} documented · ${c.community} community · ${c.inferred} inferred${LIVE ? "" : " (demo)"}`, level: "found" },
          ]);
        }
        setPhase("done");
        setRedirectIn(4);
        break;
      case "error":
        setError(ev.message);
        setPhase("error");
        break;
    }
  }

  function reset() {
    abortRef.current?.abort();
    setPhase("idle");
    setRedirectIn(null);
  }

  const doneCount = Object.values(stages).filter((s) => s === "done").length;
  const progress = phase === "done" ? 1 : Math.min(0.98, 1 - eta / Math.max(1, etaTotal));
  // Mush works harder (and turns purple) when the run is well past its ETA or keeps hitting warnings.
  const warnings = logs.filter((l) => l.level === "warn").length;
  const struggling = phase === "running" && ((eta <= 0 && elapsed > etaTotal + 10) || warnings >= 3);

  /* ── idle ─────────────────────────────────────────────── */
  if (phase === "idle") {
    return (
      <div className="mx-auto w-full max-w-page border-x border-line-3">
        <div className="px-5 pb-12 pt-14 md:px-10 md:pt-20">
          <Eyebrow>Generate a guide</Eyebrow>
          <h1 className="mt-5 max-w-[820px] text-[36px] font-normal leading-[1.1] tracking-[-0.025em] md:text-[52px]">
            Investigate any app, <span className="hl-block">in real time.</span>
          </h1>
          <p className="mt-5 max-w-[620px] text-[16px] leading-[26px] text-ink-2">
            Give us an app name or its website. An agent finds the developer docs, works out how to register an OAuth app and
            what review stands between you and real users, then writes a guide in the same format as the library.
          </p>

          <form
            className="mt-9 flex max-w-[760px] flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              start(query);
            }}
          >
            <label className="flex h-12 flex-1 items-center gap-3 border border-line-2 bg-surface px-4 focus-within:border-ink">
              <span className="sr-only">App name or website</span>
              <span aria-hidden className="font-mono text-[13px] text-ink-4">
                &gt;
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="zoho.com or “Zoho CRM”"
                className="h-full w-full bg-transparent font-mono text-[14px] text-ink outline-none placeholder:text-ink-4"
                autoFocus
                spellCheck={false}
                autoComplete="off"
              />
            </label>
            <button type="submit" className={btn("primary") + " h-12"} disabled={!query.trim()}>
              Investigate <ArrowRight />
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-eyebrow uppercase text-ink-4">Try</span>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setQuery(s);
                  start(s);
                }}
                className="rounded-full border border-line-3 bg-surface px-3.5 py-1.5 text-[13px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-line-3 px-5 py-10 md:px-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Mush height={34} />
              <MonoLabel>What the agent does · usually 2–3 min</MonoLabel>
            </div>
            {LIVE ? (
              <span className="font-mono text-[11px] uppercase text-t1-fg">Live: Gemini + Google Search</span>
            ) : (
              <span className="font-mono text-[11px] uppercase text-t3-fg">Demo mode: simulated run, about 45 s</span>
            )}
          </div>
          <ol className="mt-5 grid grid-cols-1 gap-px bg-line-3 md:grid-cols-5">
            {STAGES.map((s, i) => (
              <li key={s.id} className="bg-bg p-4 md:p-5">
                <div className="font-mono text-[11px] text-ink-4">{String(i + 1).padStart(2, "0")}</div>
                <div className="mt-2 text-[14px] font-medium leading-5">{s.label}</div>
                <p className="mt-1.5 text-[13px] leading-[19px] text-ink-3">{s.detail}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-[700px] text-[13px] leading-5 text-ink-3">
            Output follows the same schema as library guides: tier, effort and wait, steps tagged agent or you, blockers, and a
            confidence label on every claim. Claims a source doesn&apos;t support are marked inferred.
          </p>
        </div>
      </div>
    );
  }

  /* ── running / done / error ───────────────────────────── */
  return (
    <div className="mx-auto w-full max-w-page border-x border-line-3">
      <div className="flex flex-col gap-4 border-b border-line-3 px-5 py-6 md:flex-row md:items-end md:justify-between md:px-10 md:py-8">
        <div className="min-w-0">
          <Eyebrow>{phase === "done" ? "Guide ready" : phase === "error" ? "Run failed" : "Investigating"}</Eyebrow>
          <h1 className="mt-3 truncate text-[30px] font-normal leading-[1.1] tracking-[-0.02em] md:text-[40px]">{name || query}</h1>
        </div>
        <button type="button" onClick={reset} className={btn("ghost", "sm") + " self-start md:self-auto"}>
          {phase === "running" ? "Cancel" : "New request"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Left: ETA, stages, email */}
        <div className="border-b border-line-3 px-5 py-8 md:px-10 lg:border-b-0 lg:border-r">
          <MushStage status={phase} thought={mushThought(phase, stages, struggling)} struggling={struggling} className="-mt-2 mb-5" />
          <div className="flex items-end justify-between gap-4">
            <div>
              <MonoLabel>{phase === "done" ? "Finished in" : "Ready in about"}</MonoLabel>
              <div className="mt-1 font-mono text-[44px] leading-[48px] tracking-[-0.02em] tabular-nums md:text-[56px] md:leading-[60px]">
                {phase === "done" ? fmt(Math.round(logs.at(-1)?.t ?? 0)) : fmt(eta)}
              </div>
            </div>
            <div className="pb-2 text-right font-mono text-[11px] uppercase text-ink-4">
              {doneCount}/{STAGES.length} stages
              <div className="mt-1 text-ink-5">Real runs: 2–3 min</div>
            </div>
          </div>

          {/* Segmented progress */}
          <div className="mt-5 flex gap-[3px]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            {STAGES.map((s) => (
              <div key={s.id} className="relative h-1.5 flex-1 overflow-hidden bg-line-3">
                <div
                  className={cx(
                    "absolute inset-y-0 left-0 bg-brand-block transition-all duration-700",
                    stages[s.id] === "done" ? "w-full" : stages[s.id] === "running" ? "w-1/2 animate-pulse" : "w-0",
                  )}
                />
              </div>
            ))}
          </div>

          <ol className="mt-7">
            {STAGES.map((s, i) => {
              const st = stages[s.id];
              return (
                <li key={s.id} className="flex gap-4 border-t border-line-3 py-3.5 last:border-b">
                  <span className="w-6 pt-[2px] font-mono text-[11px] text-ink-4">{String(i + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <div className={cx("text-[15px] leading-5", st === "pending" ? "text-ink-4" : "text-ink")}>{s.label}</div>
                    {st === "running" && <div className="mt-1 text-[13px] leading-[18px] text-ink-3">{s.detail}</div>}
                  </div>
                  <StageGlyph status={st} />
                </li>
              );
            })}
          </ol>

          {phase === "done" && guide && (
            <div className="mt-7 border border-t1-line bg-t1-bg p-5">
              <div className="font-mono text-badge uppercase text-t1-fg">Done</div>
              <div className="mt-1.5 text-[16px] font-medium leading-6 text-ink">
                Guide for {guide.name} is ready{redirectIn !== null ? `. Opening it in ${redirectIn}…` : "."}
              </div>
              <p className="mt-1 text-[13px] leading-5 text-ink-3">
                {LIVE
                  ? guideUrl
                    ? "Researched live from the sources in the log and saved. The link is permanent and shareable."
                    : "Researched live from the sources in the log. It couldn't be saved, so it lives in this browser tab only."
                  : "Demo output from a template. With the agent connected, this page would link to a permanent, shareable URL."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={guideUrl ?? `/drafts/${guide.slug}`} className={btn("primary", "sm")}>
                  Open guide <ArrowRight />
                </Link>
                {redirectIn !== null && (
                  <button type="button" onClick={() => setRedirectIn(null)} className={btn("secondary", "sm")}>
                    Stay here
                  </button>
                )}
              </div>
            </div>
          )}

          {phase === "error" && (
            <div className="mt-7 border border-t4-line bg-t4-bg p-5 text-[14px] text-ink">
              {error || "Something went wrong."}
              <button type="button" onClick={() => start(query)} className={btn("secondary", "sm") + " ml-3"}>
                Retry
              </button>
            </div>
          )}

          {phase === "running" && <NotifyMe />}
        </div>

        {/* Right: live log */}
        <div className="px-5 py-8 md:px-10">
          <div className="flex items-center justify-between">
            <MonoLabel>Agent log</MonoLabel>
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase text-ink-4">
              {phase === "running" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-t1-solid" />}
              {phase === "running" ? "Live" : "Ended"}
            </span>
          </div>
          <div
            ref={logRef}
            className="mt-3 h-[420px] overflow-y-auto rounded-[8px] border border-white/10 bg-terminal px-4 py-3 font-mono text-[12px] leading-[20px] text-white/85 lg:h-[520px]"
            aria-live="polite"
          >
            {logs.map((l, i) => (
              <div key={i} className="flex gap-3">
                <span className="shrink-0 tabular-nums text-white/35">{l.t.toFixed(1).padStart(5, "0")}</span>
                <span
                  className={cx(
                    "w-3 shrink-0",
                    l.level === "found" ? "text-[#5ad38c]" : l.level === "warn" ? "text-[#f2c14e]" : "text-white/35",
                  )}
                >
                  {l.level === "found" ? "✓" : l.level === "warn" ? "!" : "·"}
                </span>
                <span className="min-w-0 break-words">
                  {l.message}
                  {l.url && <span className="block truncate text-[#7db8ff]">{l.url}</span>}
                </span>
              </div>
            ))}
            {phase === "running" && <span className="ml-[70px] inline-block h-3.5 w-2 animate-pulse bg-white/60 align-middle" />}
          </div>
          <p className="mt-3 text-[12px] leading-[18px] text-ink-4">
            {LIVE
              ? "Live log. Pages marked Read were fetched for real; the writer sees only those pages."
              : "Demo mode. The URLs and findings above are illustrative; the connected agent will stream its real reads here."}
          </p>
        </div>
      </div>
    </div>
  );
}

function NotifyMe() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <div className="mt-7 border border-line-2 bg-surface p-5">
      <div className="text-[14px] font-medium">Don&apos;t want to wait?</div>
      <p className="mt-1 text-[13px] leading-5 text-ink-3">We&apos;ll email you the link when the guide is ready.</p>
      {sent ? (
        <p className="mt-3 font-mono text-[12px] uppercase text-ink-2">
          Noted: {email}. <span className="text-ink-4">(Not wired up in this demo. Nothing was sent.)</span>
        </p>
      ) : (
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (/.+@.+\..+/.test(email)) setSent(true);
          }}
        >
          <label className="flex h-10 flex-1 items-center border border-line-2 bg-bg px-3 focus-within:border-ink">
            <span className="sr-only">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full bg-transparent text-[14px] outline-none placeholder:text-ink-4"
            />
          </label>
          <button type="submit" className={btn("secondary", "sm") + " h-10"}>
            Email me when ready
          </button>
        </form>
      )}
    </div>
  );
}

/** A few words for Mush's thought bubble. Mush never speaks; this is all it "thinks". */
function mushThought(phase: "idle" | "running" | "done" | "error", stages: Record<StageId, StageStatus>, struggling: boolean): string {
  if (phase === "done") return "Oh, it's done!";
  if (phase === "error") return "Oops… try again?";
  if (struggling) return "Trying hard…";
  const current = STAGES.find((s) => stages[s.id] === "running")?.id ?? STAGES.find((s) => stages[s.id] === "pending")?.id;
  switch (current) {
    case "read":
      return "Reading docs…";
    case "review":
      return "Hmm, checking rules…";
    case "write":
      return "Working hard…";
    case "verify":
      return "Double-checking…";
    default:
      return "Searching…";
  }
}

function StageGlyph({ status }: { status: StageStatus }) {
  if (status === "done")
    return (
      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-t1-fg">
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M1.5 5.2 4 7.6 8.6 2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        Done
      </span>
    );
  if (status === "running")
    return (
      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-brand">
        <span className="h-1.5 w-1.5 animate-pulse bg-brand" />
        Running
      </span>
    );
  return <span className="font-mono text-[10px] uppercase text-ink-5">Queued</span>;
}

function initialStages(): Record<StageId, StageStatus> {
  return { discover: "pending", read: "pending", review: "pending", write: "pending", verify: "pending" };
}

function fmt(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const LIVE = process.env.NEXT_PUBLIC_GENERATOR === "api";

function countConfidence(g: unknown) {
  const c = { documented: 0, community: 0, inferred: 0, tested: 0 };
  const walk = (n: unknown) => {
    if (Array.isArray(n)) n.forEach(walk);
    else if (n && typeof n === "object") {
      const conf = (n as { confidence?: keyof typeof c }).confidence;
      if (conf && conf in c) c[conf]++;
      Object.entries(n).forEach(([k, v]) => k !== "sources" && walk(v));
    }
  };
  walk(g);
  return c;
}
