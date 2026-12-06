import Link from "next/link";
import type { Fact, Confidence, Guide, SourceIds, Step } from "@/lib/guide";
import { formatRange, GATE_LABEL, TIER_HELP, TIER_LABEL } from "@/lib/guide";
import type { LogoData } from "@/lib/icons";
import {
  AppLogo,
  CONFIDENCE_COPY,
  ConfidenceBadge,
  ConfidenceGlyph,
  cx,
  Eyebrow,
  ManagedTag,
  OwnerTag,
  RichText,
  TierBadge,
  TierMeter,
} from "../ui";
import { GuideActions } from "./GuideActions";
import { GuideToc, type TocItem } from "./GuideToc";
import { CopyValue } from "./CopyValue";
import { OpenOnHash } from "./OpenOnHash";

/** "Yes. Leave the app in Testing…" -> "Yes" */
export function shortAnswer(text: string) {
  const first = text.split(/[.:;,]/)[0].trim();
  return first.length <= 10 ? first : "See note";
}

export function GuideView({ guide, logo, shareUrl }: { guide: Guide; logo: LogoData; shareUrl?: string }) {
  const srcIndex = new Map(guide.sources.map((s, i) => [s.id, i + 1]));
  const phases = groupSteps(guide.steps);
  const counts = countConfidence(guide);
  const owners = {
    agent: guide.steps.filter((s) => s.owner === "agent").length,
    you: guide.steps.filter((s) => s.owner === "you").length,
    both: guide.steps.filter((s) => s.owner === "agent+you").length,
  };
  const topBlockers = [...guide.blockers].sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);

  const toc: TocItem[] = [
    { id: "key-points", label: "Key points" },
    { id: "approval", label: "What needs approval" },
    { id: "who-does-what", label: "Who does what" },
    { id: "requirements", label: "Before you start" },
    { id: "steps", label: "Steps" },
    ...phases.map((p, i) => ({ id: `phase-${i + 1}`, label: p.phase, depth: 1 as const })),
    { id: "blockers", label: "Blockers" },
    { id: "scopes", label: "Scopes" },
    { id: "next", label: "Connect to Composio" },
    { id: "verification", label: "What we verified" },
    { id: "sources", label: "Sources" },
  ];

  const Refs = ({ ids }: { ids: SourceIds }) =>
    ids.length ? (
      <span className="inline-flex flex-wrap gap-1">
        {ids.map((id) =>
          srcIndex.has(id) ? (
            <a key={id} href={`#src-${id}`} className="font-mono text-[10px] text-brand hover:underline" title={guide.sources[srcIndex.get(id)! - 1].title}>
              [{srcIndex.get(id)}]
            </a>
          ) : null,
        )}
      </span>
    ) : null;

  const Provenance = ({ c, ids, className }: { c: Confidence; ids: SourceIds; className?: string }) => (
    <span className={cx("inline-flex flex-wrap items-center gap-2", className)}>
      <ConfidenceBadge c={c} />
      <Refs ids={ids} />
    </span>
  );

  /** Compact provenance: glyph + refs, for dense lists. */
  const Tiny = ({ c, ids }: { c: Confidence; ids: SourceIds }) => (
    <span className={cx("ml-1.5 inline-flex items-center gap-1 align-middle", CONF_TEXT[c])} title={CONFIDENCE_COPY[c].label}>
      <ConfidenceGlyph c={c} />
      <Refs ids={ids} />
    </span>
  );

  return (
    <article className="pb-20">
      <OpenOnHash />
      {/* ── Hero ───────────────────────────────────────── */}
      <div className="mx-auto w-full max-w-page border-x border-line-3 px-5 pb-10 pt-8 md:px-10 md:pb-12 md:pt-10">
        <nav aria-label="Breadcrumb" className="no-print font-mono text-eyebrow uppercase text-ink-4">
          <Link href="/" className="hover:text-ink">
            Library
          </Link>
          <span className="mx-2">/</span>
          <span className="text-ink-2">{guide.name}</span>
        </nav>

        {guide.origin === "generated" && guide.sources.length > 0 && (
          <div className="mt-6 border border-line-2 bg-surface px-4 py-3 text-[13px] leading-5 text-ink-2">
            <span className="mr-2 font-mono text-badge uppercase text-brand">Agent-generated</span>
            Researched by an agent from {guide.sources.length} sources on {guide.lastVerified}. Not reviewed by a person yet:
            check anything marked inferred before you rely on it.
          </div>
        )}
        {guide.origin === "generated" && guide.sources.length === 0 && (
          <div className="mt-6 border border-t3-line bg-t3-bg px-4 py-3 text-[13px] leading-5 text-ink-2">
            <span className="mr-2 font-mono text-badge uppercase text-t3-fg">Demo output</span>
            The research agent isn&apos;t connected yet. This guide comes from a placeholder template; every claim is marked
            inferred. Don&apos;t follow it for a real setup.
          </div>
        )}

        <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <AppLogo logo={logo} size={28} />
              <span className="font-mono text-[12px] uppercase text-ink-3">{guide.category}</span>
            </div>
            <h1 className="mt-4 text-[34px] font-normal leading-[1.1] tracking-[-0.025em] md:text-[44px]">
              {guide.name} OAuth app <span className="text-brand">setup</span>
            </h1>
            <p className="mt-4 max-w-[640px] text-[17px] leading-[27px] text-ink">
              <RichText text={guide.verdict} />
            </p>

            {/* Difficulty, explained */}
            <div className="mt-6 flex max-w-[640px] gap-4 border-l-2 border-ink py-1 pl-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-[11px] uppercase text-ink-4">Difficulty</span>
                  <TierMeter level={guide.tier.level} />
                  <span className="font-mono text-[12px] uppercase text-ink">
                    {guide.tier.level} of 4 · {TIER_LABEL[guide.tier.level]}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] leading-[21px] text-ink-3">{TIER_HELP[guide.tier.level]}</p>
              </div>
            </div>

            <GuideActions guide={guide} shareUrl={shareUrl} className="mt-7" />
          </div>

          {/* Summary card: the three numbers */}
          <aside className="self-start rounded-float border border-line-2 bg-surface shadow-float" aria-label="Summary">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <AppLogo logo={logo} size={20} />
                <span className="text-[15px] font-medium">{guide.name}</span>
              </div>
              <TierBadge level={guide.tier.level} short />
            </div>
            <dl className="divide-y divide-line">
              <Stat label="Your effort" value={formatRange(guide.time.activeEffort)} hint="Hands-on time" />
              <Stat label="Approval wait" value={formatRange(guide.time.approvalWait)} hint="Waiting on the provider" />
              <Stat
                label="Test before approval?"
                value={shortAnswer(guide.time.canTestBeforeApproval.text)}
                hint="With your own account"
              />
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
              <ManagedTag status={guide.composio.managedAuth} />
              <span className="font-mono text-[10px] uppercase text-ink-4">
                {owners.agent + owners.both} of {guide.steps.length} steps an agent can help
              </span>
            </div>
          </aside>
        </div>
      </div>

      {/* ── Key points (highlighted) ───────────────────── */}
      <div id="key-points" className="scroll-mt-nav mx-auto w-full max-w-page border-x border-t border-line-3 bg-surface px-5 py-8 md:px-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <Eyebrow>Key points</Eyebrow>
          <span className="font-mono text-[10px] uppercase text-ink-4">Read these first</span>
        </div>
        <ol className="mt-3 max-w-[900px] border-t border-line-2">
          {guide.keyPoints.map((k, i) => (
            <li key={i} className="flex gap-3 border-b border-line-2 py-3">
              <span className="mt-[2px] flex h-5 w-5 shrink-0 items-center justify-center bg-brand-block font-mono text-[10px] text-white">
                {i + 1}
              </span>
              <span className="text-[15px] font-medium leading-[22px] text-ink">
                <RichText text={k} />
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* ── Legend strip ───────────────────────────────── */}
      <div className="mx-auto w-full max-w-page border-x border-t border-line-3 px-5 py-3 md:px-10">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink-3">
          <span className="font-mono text-[10px] uppercase text-ink-4">Labels</span>
          {(["tested", "documented", "community", "inferred"] as Confidence[]).map((c) => (
            <span key={c} className="inline-flex items-center gap-2" title={CONFIDENCE_COPY[c].help}>
              <ConfidenceBadge c={c} />
              <span className="hidden lg:inline">{CONFIDENCE_COPY[c].help}</span>
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <OwnerTag owner="agent" /> <OwnerTag owner="you" />
            <span className="hidden lg:inline">Who does the step</span>
          </span>
          <span className="ml-auto font-mono text-[10px] uppercase text-ink-4">
            {counts.documented} documented · {counts.inferred} inferred · {counts.tested} tested · verified {guide.lastVerified}
          </span>
        </div>
      </div>

      {/* ── Body ───────────────────────────────────────── */}
      <div className="mx-auto flex w-full max-w-page flex-col border-x border-t border-line-3 lg:flex-row">
        <GuideToc items={toc} />

        <div className="min-w-0 flex-1 px-5 py-10 md:px-10 lg:max-w-[880px]">
          {/* Who does what */}
          <Section id="approval" eyebrow="Gates and use cases" title="What needs approval">
            <div className="grid grid-cols-2 gap-px border border-line-2 bg-line-2 md:grid-cols-4">
              {(Object.keys(GATE_LABEL) as (keyof Guide["gates"])[]).map((k) => {
                const g = guide.gates[k];
                return (
                  <div key={k} className="bg-surface p-4">
                    <div className="font-mono text-[10px] uppercase text-ink-4">{GATE_LABEL[k]}</div>
                    <GateTag status={g.status} />
                    <p className="mt-2 text-[13px] leading-[19px] text-ink-2">
                      <RichText text={g.note} />
                      <Tiny c={g.confidence} ids={g.sourceIds} />
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 overflow-x-auto border border-line-solid bg-surface">
              <table className="w-full min-w-[600px] border-collapse text-left text-[14px] leading-[21px]">
                <thead>
                  <tr className="bg-muted">
                    <th className="px-3 py-2.5 font-semibold">If your agent needs to…</th>
                    <th className="w-[170px] px-3 py-2.5 font-semibold">Difficulty</th>
                    <th className="w-[110px] px-3 py-2.5 font-semibold">Wait</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.useCases.map((u) => (
                    <tr key={u.id} className="border-t border-line-solid align-top">
                      <td className="px-3 py-3">
                        <div className="font-medium text-ink">
                          {u.name}
                          {!u.common && <span className="ml-2 font-mono text-[10px] uppercase text-ink-4">less common</span>}
                          <Tiny c={u.confidence} ids={u.sourceIds} />
                        </div>
                        {u.scopes.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {u.scopes.map((sc) => (
                              <code key={sc} className="bg-muted px-1.5 py-[1px] font-mono text-[11.5px] text-ink-2">
                                {sc.replace("https://www.googleapis.com/auth/", "")}
                              </code>
                            ))}
                          </div>
                        )}
                        {u.note && (
                          <div className="mt-1 text-[13px] leading-[19px] text-ink-3">
                            <RichText text={u.note} />
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <TierBadge level={u.tier} short />
                        <div className="mt-1 text-[12px] text-ink-3">{TIER_LABEL[u.tier]}</div>
                      </td>
                      <td className="px-3 py-3 font-mono text-[13px] text-ink">{formatRange(u.approvalWait)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[12.5px] leading-5 text-ink-4">
              The guide&apos;s overall difficulty is the hardest of the common use cases.
            </p>
          </Section>

          <Section id="who-does-what" eyebrow="At a glance" title="Who does what">
            <div className="grid grid-cols-1 border border-line-2 bg-surface md:grid-cols-2">
              <OwnerCol owner="agent" title="An agent can" claims={guide.agentVsYou.agentCan} Tiny={Tiny} />
              <OwnerCol owner="you" title="You have to" claims={guide.agentVsYou.youMust} Tiny={Tiny} className="border-t md:border-l md:border-t-0" />
            </div>
            <Callout label="Composio">
              <span className="font-medium text-ink">
                {guide.composio.managedAuth === "available"
                  ? `Composio already manages an OAuth app for ${guide.name}.`
                  : guide.composio.managedAuth === "not-available"
                    ? `Composio has no managed app for ${guide.name}. You need your own.`
                    : `We couldn't confirm whether Composio manages an app for ${guide.name}.`}
              </span>{" "}
              {guide.composio.managedAuth === "available" &&
                "Set up your own only if you need your name on the consent screen, extra scopes, or your own rate limits."}{" "}
              <a href={guide.composio.docsUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline">
                Toolkit docs ↗
              </a>
            </Callout>
          </Section>

          {/* Requirements */}
          <Section id="requirements" eyebrow="Requirements" title="Before you start">
            <ul className="border-t border-line-2">
              {guide.requirements.map((r) => (
                <li key={r.id} className="border-b border-line-2">
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
                      <Chevron />
                      <span className="min-w-0 flex-1 text-[15px] leading-[22px] text-ink">
                        {r.title}
                        <Tiny c={r.confidence} ids={r.sourceIds} />
                      </span>
                      <span className="shrink-0 font-mono text-[10px] uppercase text-ink-4">{WHEN_LABEL[r.when]}</span>
                    </summary>
                    <p className="pb-4 pl-7 text-[14px] leading-[22px] text-ink-3">
                      <RichText text={r.detail} />
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          </Section>

          {/* Steps */}
          <Section id="steps" eyebrow={`${guide.steps.length} steps · click a step for details`} title="Steps">
            {phases.map((p, pi) => (
              <div key={p.phase} id={`phase-${pi + 1}`} className="scroll-mt-nav mt-7 first:mt-0">
                <div className="mb-2 flex items-baseline gap-3">
                  <span className="font-mono text-[11px] uppercase text-ink-4">Phase {pi + 1}</span>
                  <h3 className="text-[17px] font-medium leading-6 tracking-[-0.01em]">{p.phase}</h3>
                </div>
                <ol className="border-l border-t border-line-2 bg-surface">
                  {p.steps.map((s) => (
                    <StepRow key={s.id} step={s} n={s.n} Provenance={Provenance} />
                  ))}
                </ol>
              </div>
            ))}
          </Section>

          {/* Blockers */}
          <Section id="blockers" eyebrow="When it goes wrong" title="Blockers">
            <ul className="border-l border-t border-line-2 bg-surface">
              {topBlockers.map((b) => (
                <li key={b.id} className="border-b border-r border-line-2">
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                      <Chevron className="mt-[5px]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <SeverityTag s={b.severity} />
                          <span className="text-[15px] font-medium leading-[22px]">{b.title}</span>
                        </div>
                        <p className="mt-1 text-[14px] leading-[21px] text-ink-2">
                          <span className="font-mono text-[10px] uppercase text-ink-4">Fix → </span>
                          <RichText text={b.fix} />
                        </p>
                      </div>
                    </summary>
                    <div className="space-y-2 px-4 pb-4 pl-11 text-[13.5px] leading-[21px] text-ink-3">
                      <p>
                        <span className="font-mono text-[10px] uppercase text-ink-4">You see: </span>
                        <RichText text={b.symptom} />
                      </p>
                      {b.fixDetail && b.fixDetail !== b.fix && (
                        <p>
                          <span className="font-mono text-[10px] uppercase text-ink-4">In detail: </span>
                          <RichText text={b.fixDetail} />
                        </p>
                      )}
                      <Provenance c={b.confidence} ids={b.sourceIds} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </Section>

          {/* Scopes */}
          <Section id="scopes" eyebrow="Permissions" title="Scopes">
            {guide.scopes.items.length > 0 ? (
              <div className="overflow-x-auto border border-line-solid bg-surface">
                <table className="w-full min-w-[560px] border-collapse text-left text-[14px] leading-[21px]">
                  <thead>
                    <tr className="bg-muted">
                      <th className="px-3 py-2.5 font-semibold">Scope</th>
                      <th className="px-3 py-2.5 font-semibold">Lets your app</th>
                      <th className="w-[100px] px-3 py-2.5 font-semibold">Class</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guide.scopes.items.map((s) => (
                      <tr key={s.scope} className="border-t border-line-solid align-top">
                        <td className="px-3 py-2.5">
                          <code className="break-all font-mono text-[12.5px] text-ink">{s.scope}</code>
                        </td>
                        <td className="px-3 py-2.5 text-ink-2">
                          <RichText text={s.grants} />
                          <Tiny c={s.confidence} ids={s.sourceIds} />
                        </td>
                        <td className="px-3 py-2.5">
                          <SensitivityTag s={s.sensitivity} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-[14px] text-ink-3">{guide.scopes.summary}</p>
            )}
          </Section>

          {/* Next */}
          <Section id="next" eyebrow="What to do next" title="Connect your app to Composio">
            <ol className="max-w-measure space-y-2">
              {guide.nextSteps.actions.map((a, i) => (
                <li key={i} className="flex gap-3 text-[15px] leading-[24px] text-ink-body">
                  <span className="mt-[3px] font-mono text-[11px] text-ink-4">{String(i + 1).padStart(2, "0")}</span>
                  <RichText text={a} />
                </li>
              ))}
            </ol>
            {guide.nextSteps.code && (
              <div className="mt-5 overflow-hidden rounded-[8px] border border-white/10 bg-terminal">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                  <span className="font-mono text-[11px] uppercase text-white/50">{guide.nextSteps.code.language}</span>
                  <CopyValue value={guide.nextSteps.code.value} dark />
                </div>
                <pre className="overflow-x-auto px-4 py-4 font-mono text-[13px] leading-[20px] text-white/90">
                  <code>{guide.nextSteps.code.value}</code>
                </pre>
              </div>
            )}
          </Section>

          {/* Verification: open questions visible, the rest folded */}
          <Section id="verification" eyebrow="Honesty section" title="What we verified">
            <div className="border border-t3-line bg-t3-bg p-5">
              <div className="flex items-center gap-2 font-mono text-badge uppercase text-t3-fg">
                <ConfidenceGlyph c="inferred" /> Open questions · {guide.openQuestions.length}
              </div>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] leading-[21px] text-ink-2 marker:text-ink-4">
                {guide.openQuestions.slice(0, 4).map((t, i) => (
                  <li key={i}>
                    <RichText text={t} />
                  </li>
                ))}
              </ul>
            </div>
            <details className="group mt-3 border border-line-2 bg-surface">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3 text-[14px] text-ink-2 [&::-webkit-details-marker]:hidden">
                <Chevron />
                Tested ({guide.verification.tested.length}), documented ({guide.verification.documented.length})
                {guide.openQuestions.length > 4 ? `, and ${guide.openQuestions.length - 4} more open questions` : ""}
              </summary>
              <div className="grid grid-cols-1 border-t border-line-2 md:grid-cols-2">
                <VerifyCol c="tested" items={guide.verification.tested} empty="Nothing yet. No agent has run this setup end to end." />
                <VerifyCol c="documented" items={guide.verification.documented} empty="—" className="border-t md:border-l md:border-t-0" />
                {guide.openQuestions.length > 4 && (
                  <VerifyCol label="More open questions" items={guide.openQuestions.slice(4)} empty="" className="border-t md:col-span-2" />
                )}
              </div>
            </details>
          </Section>

          {/* Sources */}
          <Section id="sources" eyebrow={`${guide.sources.length} sources`} title="Sources">
            <details id="sources-list" className="group border border-line-2 bg-surface">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3 text-[14px] text-ink-2 [&::-webkit-details-marker]:hidden">
                <Chevron />
                Show all {guide.sources.length} sources
              </summary>
              <ol className="border-t border-line-2 px-5">
                {guide.sources.map((s, i) => (
                  <li key={s.id} id={`src-${s.id}`} className="scroll-mt-nav flex gap-4 border-b border-line-2 py-2.5 last:border-b-0 target:bg-brand-tint">
                    <span className="w-7 shrink-0 font-mono text-[12px] text-ink-4">[{i + 1}]</span>
                    <div className="min-w-0">
                      <a href={s.url} target="_blank" rel="noreferrer" className="text-[14px] leading-5 text-brand hover:underline">
                        {s.title}
                      </a>
                      <div className="mt-0.5 font-mono text-[10px] uppercase text-ink-4">
                        {s.publisher} · <span className="normal-case">{hostPath(s.url)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </details>
          </Section>
        </div>
      </div>
    </article>
  );
}

/* ── pieces ─────────────────────────────────────────────── */

const SEV_ORDER = { "hard-stop": 0, common: 1, gotcha: 2 } as const;

const CONF_TEXT: Record<Confidence, string> = {
  tested: "text-t1-fg",
  documented: "text-t2-fg",
  community: "text-t3-fg",
  inferred: "text-ink-4",
};

const WHEN_LABEL: Record<Guide["requirements"][number]["when"], string> = {
  always: "Always",
  "before-other-users": "Before other users",
  "sensitive-scopes": "Sensitive scopes",
  publishing: "To publish",
  conditional: "Sometimes",
};

function Section({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-nav mb-12 last:mb-0">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mb-4 mt-2 text-[26px] font-normal leading-[1.15] tracking-[-0.02em] md:text-[28px]">{title}</h2>
      {children}
    </section>
  );
}

function Callout({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 border border-line-solid bg-muted/60 px-4 py-3 text-[13.5px] leading-[21px] text-ink-2">
      <span className="mr-2 font-mono text-[10px] uppercase text-ink-4">{label}</span>
      {children}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-5 py-3.5">
      <div>
        <dt className="font-mono text-[10px] uppercase text-ink-4">{label}</dt>
        <div className="mt-0.5 text-[12px] text-ink-4">{hint}</div>
      </div>
      <dd className="text-[26px] font-normal leading-8 tracking-[-0.02em] text-ink">{value}</dd>
    </div>
  );
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className={cx("shrink-0 text-ink-4 transition-transform group-open:rotate-90", className)}>
      <path d="M3.5 1.5 7 5l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function OwnerCol({
  owner,
  title,
  claims,
  Tiny,
  className,
}: {
  owner: "agent" | "you";
  title: string;
  claims: Fact[];
  Tiny: (p: { c: Confidence; ids: SourceIds }) => React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("border-line-2 p-5", className)}>
      <div className="flex items-center gap-2">
        <OwnerTag owner={owner} />
        <span className="text-[14px] font-medium">{title}</span>
      </div>
      <ClaimItems claims={claims.slice(0, 4)} Tiny={Tiny} />
      {claims.length > 4 && (
        <details className="group mt-2">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-mono text-[10px] uppercase text-ink-4 hover:text-ink [&::-webkit-details-marker]:hidden">
            <Chevron /> {claims.length - 4} more
          </summary>
          <ClaimItems claims={claims.slice(4)} Tiny={Tiny} />
        </details>
      )}
    </div>
  );
}

function ClaimItems({ claims, Tiny }: { claims: Fact[]; Tiny: (p: { c: Confidence; ids: SourceIds }) => React.ReactNode }) {
  return (
    <ul className="mt-3 space-y-2">
      {claims.map((c, i) => (
        <li key={i} className="flex gap-2.5 text-[14px] leading-[21px] text-ink-body">
          <span aria-hidden className="mt-[8px] h-1 w-1 shrink-0 bg-ink-4" />
          <span>
            <RichText text={c.text} />
            <Tiny c={c.confidence} ids={c.sourceIds} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function StepRow({
  step,
  n,
  Provenance,
}: {
  step: Step;
  n: number;
  Provenance: (p: { c: Confidence; ids: SourceIds; className?: string }) => React.ReactNode;
}) {
  return (
    <li id={`step-${step.id}`} className="scroll-mt-nav border-b border-r border-line-2">
      <details className="group">
        <summary className="grid cursor-pointer list-none grid-cols-[40px_minmax(0,1fr)] items-stretch transition-colors hover:bg-sunk md:grid-cols-[56px_minmax(0,1fr)] [&::-webkit-details-marker]:hidden">
          <span className="border-r border-line-2 py-3.5 text-center font-mono text-[12px] text-ink-4">{String(n).padStart(2, "0")}</span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium leading-[22px]">{step.title}</span>
              {step.detail && (
                <span className="mt-0.5 block text-[13px] leading-[19px] text-ink-3">
                  <RichText text={step.detail} />
                </span>
              )}
            </span>
            <OwnerTag owner={step.owner} />
            <span className="w-[86px] text-right font-mono text-[10.5px] uppercase text-ink-4 max-sm:w-auto">{step.time}</span>
            <Chevron />
          </span>
        </summary>
        <div className="border-t border-line px-4 pb-5 pt-3 md:pl-[72px]">
          <p className="text-[14.5px] leading-[23px] text-ink-body">
            <RichText text={step.body} />
          </p>
          {step.actions && step.actions.length > 0 && (
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-[14px] leading-[22px] text-ink-2 marker:font-mono marker:text-[11px] marker:text-ink-4">
              {step.actions.map((a, i) => (
                <li key={i} className="pl-1">
                  <RichText text={a} />
                </li>
              ))}
            </ol>
          )}
          {step.values && step.values.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {step.values.map((v) => (
                <div key={v.label + v.value} className="flex flex-col border border-line-solid bg-muted sm:flex-row sm:items-stretch">
                  <div className="shrink-0 border-b border-line-solid px-3 py-1.5 font-mono text-[10px] uppercase leading-5 text-ink-4 sm:w-[150px] sm:border-b-0 sm:border-r">
                    {v.label}
                  </div>
                  <code className="min-w-0 flex-1 break-all px-3 py-1.5 font-mono text-[12.5px] leading-5 text-ink">{v.value}</code>
                  <CopyValue value={v.value} className="no-print self-end sm:self-auto" />
                </div>
              ))}
            </div>
          )}
          {step.agentNote && (
            <div className="mt-3 flex gap-2 text-[13px] leading-5 text-ink-3">
              <span className="mt-[1px] shrink-0 font-mono text-[10px] uppercase text-ink-4">Agent →</span>
              <RichText text={step.agentNote} />
            </div>
          )}
          <Provenance c={step.confidence} ids={step.sourceIds} className="mt-3" />
        </div>
      </details>
    </li>
  );
}

function GateTag({ status }: { status: "open" | "review" | "gated" | "n/a" }) {
  const style =
    status === "open"
      ? "border-t1-line bg-t1-bg text-t1-fg"
      : status === "review"
        ? "border-t3-line bg-t3-bg text-t3-fg"
        : status === "gated"
          ? "border-t4-line bg-t4-bg text-t4-fg"
          : "border-line-2 text-ink-4";
  const label = status === "open" ? "Open" : status === "review" ? "Review" : status === "gated" ? "Gated" : "N/A";
  return <span className={cx("mt-2 inline-flex border px-1.5 py-[2px] font-mono text-badge uppercase", style)}>{label}</span>;
}

function SensitivityTag({ s }: { s: string }) {
  const style =
    s === "restricted"
      ? "text-t4-fg border-t4-line bg-t4-bg"
      : s === "sensitive"
        ? "text-t3-fg border-t3-line bg-t3-bg"
        : s === "basic"
          ? "text-ink-2 border-line-strong"
          : "text-ink-4 border-line-2";
  return <span className={cx("inline-flex border px-1.5 py-[2px] font-mono text-badge uppercase", style)}>{s}</span>;
}

function SeverityTag({ s }: { s: "gotcha" | "common" | "hard-stop" }) {
  const style =
    s === "hard-stop" ? "text-t4-fg border-t4-line bg-t4-bg" : s === "common" ? "text-t3-fg border-t3-line bg-t3-bg" : "text-ink-2 border-line-strong";
  return <span className={cx("inline-flex border px-1.5 py-[2px] font-mono text-badge uppercase", style)}>{s.replace("-", " ")}</span>;
}

function VerifyCol({ c, label, items, empty, className }: { c?: Confidence; label?: string; items: string[]; empty: string; className?: string }) {
  return (
    <div className={cx("border-line-2 p-5", className)}>
      <div className="flex items-center gap-2">
        {c ? <ConfidenceBadge c={c} /> : <span className="font-mono text-badge uppercase text-ink-3">{label}</span>}
        <span className="font-mono text-[10px] text-ink-4">{items.length}</span>
      </div>
      {items.length ? (
        <ul className="mt-3 space-y-2">
          {items.map((t, i) => (
            <li key={i} className="text-[13.5px] leading-[20px] text-ink-2">
              <RichText text={t} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[13.5px] leading-[20px] text-ink-4">{empty}</p>
      )}
    </div>
  );
}

function groupSteps(steps: Step[]) {
  const out: { phase: string; steps: (Step & { n: number })[] }[] = [];
  steps.forEach((s, i) => {
    let g = out.find((p) => p.phase === s.phase);
    if (!g) {
      g = { phase: s.phase, steps: [] };
      out.push(g);
    }
    g.steps.push({ ...s, n: i + 1 });
  });
  return out;
}

export function countConfidence(g: Guide) {
  const all: Confidence[] = [
    g.tier.reason.confidence,
    g.composio.note.confidence,
    g.time.activeEffort.confidence,
    g.time.approvalWait.confidence,
    g.time.canTestBeforeApproval.confidence,
    ...g.agentVsYou.agentCan.map((c) => c.confidence),
    ...g.agentVsYou.youMust.map((c) => c.confidence),
    ...g.requirements.map((r) => r.confidence),
    ...g.steps.map((s) => s.confidence),
    ...g.scopes.items.map((s) => s.confidence),
    ...g.blockers.map((b) => b.confidence),
  ];
  return {
    tested: all.filter((c) => c === "tested").length,
    documented: all.filter((c) => c === "documented").length,
    inferred: all.filter((c) => c === "inferred").length,
  };
}

function hostPath(url: string) {
  try {
    const u = new URL(url);
    const p = u.pathname.length > 48 ? u.pathname.slice(0, 46) + "…" : u.pathname;
    return u.host + (p === "/" ? "" : p);
  } catch {
    return url;
  }
}
