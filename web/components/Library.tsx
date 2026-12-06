"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { Tier } from "@/lib/guide";
import { TIER_LABEL } from "@/lib/guide";
import type { LibraryItem } from "@/lib/library";
import { Mush } from "./Mush";
import { AppLogo, ArrowRight, btn, cx, ManagedTag, MonoLabel, TierBadge, TierMeter } from "./ui";

type ManagedFilter = "all" | "available" | "not-available";
type Sort = "tier" | "wait" | "name";

export function Library({
  items,
  directory,
}: {
  items: LibraryItem[];
  directory: { managed: number; byo: number; checked: string };
}) {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState(params?.get("q") ?? "");
  const [tiers, setTiers] = useState<Set<Tier>>(new Set());
  const [managed, setManaged] = useState<ManagedFilter>("all");
  const [sort, setSort] = useState<Sort>("tier");

  const guides = items.filter((i): i is Extract<LibraryItem, { kind: "guide" }> => i.kind === "guide");
  const stubs = items.filter((i): i is Extract<LibraryItem, { kind: "stub" }> => i.kind === "stub");

  const query = q.trim().toLowerCase();
  const matchesQuery = (name: string, category: string) =>
    !query || name.toLowerCase().includes(query) || category.toLowerCase().includes(query);

  const shownGuides = useMemo(() => {
    const list = guides.filter(
      (g) =>
        matchesQuery(g.name, g.category) &&
        (tiers.size === 0 || tiers.has(g.tier)) &&
        (managed === "all" || g.managed === managed),
    );
    return [...list].sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : sort === "wait" ? a.waitSort - b.waitSort : a.tier - b.tier || a.waitSort - b.waitSort,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guides, query, tiers, managed, sort]);

  const shownStubs = stubs.filter(
    (s) => matchesQuery(s.name, s.category) && tiers.size === 0 && (managed === "all" || s.managed === managed),
  );

  const tierCounts = ([1, 2, 3, 4] as Tier[]).map((t) => guides.filter((g) => g.tier === t).length);
  const managedCounts = {
    available: guides.filter((g) => g.managed === "available").length + stubs.filter((s) => s.managed === "available").length,
    "not-available": guides.filter((g) => g.managed === "not-available").length + stubs.filter((s) => s.managed === "not-available").length,
  };

  function toggleTier(t: Tier) {
    setTiers((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  }

  const looksLikeUrl = /\.[a-z]{2,}/i.test(query) || query.startsWith("http");
  const nothingFound = shownGuides.length === 0 && shownStubs.length === 0;
  const filtersActive = tiers.size > 0 || managed !== "all" || query.length > 0;

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    if (nothingFound && q.trim()) router.push(`/request?app=${encodeURIComponent(q.trim())}`);
  }

  return (
    <div className="mx-auto w-full max-w-page border-x border-t border-line-3">
      {/* Search bar row */}
      <form onSubmit={submitSearch} className="flex flex-col gap-3 border-b border-line-3 px-5 py-5 md:flex-row md:items-center md:px-10">
        <label className="flex h-11 flex-1 items-center gap-3 border border-line-2 bg-surface px-3 focus-within:border-ink">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="shrink-0 text-ink-4">
            <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="m10.5 10.5 3.6 3.6" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          <span className="sr-only">Search apps</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search an app, or paste its website"
            className="h-full w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-4"
            autoComplete="off"
            spellCheck={false}
          />
          {q && (
            <button type="button" onClick={() => setQ("")} className="font-mono text-badge uppercase text-ink-4 hover:text-ink">
              Clear
            </button>
          )}
        </label>
        <div className="flex items-center gap-3">
          <label className="flex h-11 items-center gap-2 border border-line-2 bg-surface px-3 font-mono text-[12px] uppercase text-ink-3">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="bg-transparent font-mono text-[12px] uppercase text-ink outline-none"
            >
              <option value="tier">Easiest first</option>
              <option value="wait">Shortest wait</option>
              <option value="name">A–Z</option>
            </select>
          </label>
          <Link href={q.trim() ? `/request?app=${encodeURIComponent(q.trim())}` : "/request"} className={btn("secondary")}>
            Generate
          </Link>
        </div>
      </form>

      <div className="flex flex-col md:flex-row">
        {/* Filters */}
        <aside className="border-b border-line-3 px-5 py-6 md:w-[272px] md:shrink-0 md:border-b-0 md:border-r md:px-7 md:py-8">
          <MonoLabel>Difficulty</MonoLabel>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 md:flex-col md:gap-0">
            {([1, 2, 3, 4] as Tier[]).map((t, i) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => toggleTier(t)}
                  aria-pressed={tiers.has(t)}
                  className={cx(
                    "flex w-full items-center gap-2.5 py-1.5 text-left text-[14px] transition-colors",
                    tiers.has(t) ? "text-brand" : "text-ink-2 hover:text-ink",
                  )}
                >
                  <Check on={tiers.has(t)} />
                  <TierMeter level={t} />
                  <span className="flex-1">{TIER_LABEL[t]}</span>
                  <span className="font-mono text-[10px] text-ink-5">{tierCounts[i]}</span>
                </button>
              </li>
            ))}
          </ul>

          <MonoLabel className="mt-7">Composio auth</MonoLabel>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 md:flex-col md:gap-0">
            {(
              [
                ["all", "All apps", items.length],
                ["not-available", "Bring your own app", managedCounts["not-available"]],
                ["available", "Managed available", managedCounts.available],
              ] as [ManagedFilter, string, number][]
            ).map(([value, label, count]) => (
              <li key={value}>
                <button
                  type="button"
                  onClick={() => setManaged(value)}
                  aria-pressed={managed === value}
                  className={cx(
                    "flex w-full items-center gap-2.5 py-1.5 text-left text-[14px] transition-colors",
                    managed === value ? "text-brand" : "text-ink-2 hover:text-ink",
                  )}
                >
                  <Radio on={managed === value} />
                  <span className="flex-1">{label}</span>
                  <span className="font-mono text-[10px] text-ink-5">{count}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-8 hidden border-t border-line-3 pt-5 md:block">
            <MonoLabel>Composio directory</MonoLabel>
            <p className="mt-2 text-[13px] leading-[19px] text-ink-3">
              {directory.managed} OAuth toolkits have a Composio-managed app. {directory.byo} need you to register your own.
            </p>
            <a
              href="https://docs.composio.dev/toolkits/managed-auth"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block font-mono text-badge uppercase text-brand hover:underline"
            >
              Source ↗
            </a>
          </div>

          {filtersActive && (
            <button
              type="button"
              onClick={() => {
                setTiers(new Set());
                setManaged("all");
                setQ("");
              }}
              className="mt-6 font-mono text-badge uppercase text-ink-3 hover:text-ink"
            >
              Reset filters
            </button>
          )}
        </aside>

        {/* Results */}
        <section className="min-w-0 flex-1 px-5 py-6 md:px-8 md:py-8" aria-live="polite">
          <MonoLabel>
            {shownGuides.length} {shownGuides.length === 1 ? "guide" : "guides"}
            {query ? ` matching “${q.trim()}”` : ""}
          </MonoLabel>

          {shownGuides.length > 0 && (
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {shownGuides.map((g) => (
                <li key={g.slug}>
                  <Link
                    href={`/guides/${g.slug}`}
                    className="group flex h-full flex-col gap-4 border border-line bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-hover hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <AppLogo logo={g.logo} size={32} />
                      <div className="flex items-center gap-1.5">
                        {g.generated && (
                          <span
                            title="Written by the research agent. Not reviewed by a person yet."
                            className="border border-line-2 px-1.5 py-[3px] font-mono text-[10px] uppercase leading-none text-brand"
                          >
                            Agent
                          </span>
                        )}
                        <TierBadge level={g.tier} short />
                      </div>
                    </div>
                    <div>
                      <div className="text-[16px] font-medium leading-5">{g.name}</div>
                      <div className="mt-0.5 font-mono text-[10px] uppercase text-ink-4">{g.category}</div>
                      <p className="mt-2 line-clamp-3 text-[14px] leading-[20px] text-ink-3">{g.verdict}</p>
                    </div>
                    <div className="mt-auto grid grid-cols-2 border-t border-line pt-3">
                      <div>
                        <div className="font-mono text-[10px] uppercase text-ink-4">Your effort</div>
                        <div className="mt-0.5 font-mono text-[13px] text-ink">{g.active}</div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase text-ink-4">Approval wait</div>
                        <div className="mt-0.5 font-mono text-[13px] text-ink">{g.wait}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <ManagedTag status={g.managed} />
                      <span className="font-mono text-[10px] uppercase text-ink-4 transition-colors group-hover:text-ink">
                        Read guide →
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {shownStubs.length > 0 && (
            <div className="mt-10">
              <div className="flex items-baseline justify-between gap-4">
                <MonoLabel>No guide yet · {shownStubs.length}</MonoLabel>
                <span className="hidden text-[13px] text-ink-3 sm:block">An agent researches the app and writes the guide.</span>
              </div>
              <ul className="mt-3 grid grid-cols-1 border-l border-t border-line bg-surface sm:grid-cols-2 xl:grid-cols-3">
                {shownStubs.map((s) => (
                  <li key={s.toolkit} className="border-b border-r border-line">
                    <Link
                      href={`/request?app=${encodeURIComponent(s.name)}&website=${encodeURIComponent(s.website)}`}
                      className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sunk"
                    >
                      <AppLogo logo={s.logo} size={20} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] leading-5">{s.name}</span>
                        <ManagedTag status={s.managed} className="!text-[9px]" />
                      </span>
                      <span className="font-mono text-[10px] uppercase text-ink-4 group-hover:text-brand">Generate →</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {nothingFound && (
            <div className="mt-4 border border-dashed border-line-strong bg-surface p-6 md:p-8">
              <Mush height={64} grass className="mb-4" />
              <div className="text-[18px] font-medium leading-6">No guide for “{q.trim() || "this filter"}” yet.</div>
              <p className="mt-2 max-w-[520px] text-[14px] leading-[22px] text-ink-3">
                {q.trim()
                  ? `An agent can read ${looksLikeUrl ? "that site's" : `${q.trim()}'s`} developer docs and write the guide now. It usually takes 2–3 minutes.`
                  : "Clear the filters, or request a guide for a specific app."}
              </p>
              {q.trim() && (
                <Link href={`/request?app=${encodeURIComponent(q.trim())}`} className={btn("primary") + " mt-5"}>
                  Generate a guide for {q.trim().length > 24 ? q.trim().slice(0, 24) + "…" : q.trim()} <ArrowRight />
                </Link>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Check({ on }: { on: boolean }) {
  return (
    <span className={cx("flex h-3.5 w-3.5 shrink-0 items-center justify-center border", on ? "border-brand bg-brand" : "border-line-strong")}>
      {on && (
        <svg width="8" height="8" viewBox="0 0 10 10" aria-hidden>
          <path d="M1.5 5.2 4 7.6 8.6 2.4" fill="none" stroke="var(--surface)" strokeWidth="1.8" />
        </svg>
      )}
    </span>
  );
}

function Radio({ on }: { on: boolean }) {
  return (
    <span className={cx("flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border", on ? "border-brand" : "border-line-strong")}>
      {on && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
    </span>
  );
}
