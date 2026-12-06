import { Suspense } from "react";
import { getAllGuides } from "@/lib/guides";
import { getStore } from "@/lib/store";
import { getLogo } from "@/lib/icons";
import { formatRange, rangeMaxMinutes, TIER_HELP, TIER_LABEL, type Tier } from "@/lib/guide";
import type { LibraryItem } from "@/lib/library";
import { CATALOG, COMPOSIO_DIRECTORY_COUNTS } from "@/data/catalog";
import { Library } from "@/components/Library";
import { Eyebrow, Frame, TierMeter } from "@/components/ui";

/** Agent-generated guides appear without a rebuild; the save route also revalidates "/". */
export const revalidate = 60;

export default async function HomePage() {
  const library = getAllGuides();
  const generated = (await getStore().list().catch(() => [])).map((s) => s.guide);
  const libraryToolkits = new Set(library.map((g) => g.composio.toolkitSlug));
  // A library guide beats an agent guide for the same app.
  const guides = [...library, ...generated.filter((g) => !libraryToolkits.has(g.composio.toolkitSlug))];
  const guideToolkits = new Set(guides.map((g) => g.composio.toolkitSlug));

  const items: LibraryItem[] = [
    ...guides.map<LibraryItem>((g) => ({
      generated: g.origin === "generated",
      kind: "guide",
      slug: g.slug,
      name: g.name,
      category: g.category,
      verdict: g.verdict,
      tier: g.tier.level,
      active: formatRange(g.time.activeEffort),
      wait: formatRange(g.time.approvalWait),
      waitSort: rangeMaxMinutes(g.time.approvalWait),
      managed: g.composio.managedAuth,
      logo: getLogo(g.logo.simpleIcons, g.name, g.logo.color),
      lastVerified: g.lastVerified,
      stepCount: g.steps.length,
    })),
    ...CATALOG.filter((c) => !guideToolkits.has(c.toolkit)).map<LibraryItem>((c) => ({
      kind: "stub",
      name: c.name,
      toolkit: c.toolkit,
      website: c.website,
      category: c.category,
      managed: c.managed ? "available" : "not-available",
      logo: getLogo(c.simpleIcons, c.name),
    })),
  ];

  return (
    <>
      <Frame top={false} className="pb-10 pt-14 md:pb-14 md:pt-20">
        <Eyebrow>OAuth app setup guides</Eyebrow>
        <h1 className="mt-5 max-w-[860px] text-[36px] font-normal leading-[1.1] tracking-[-0.025em] md:text-[52px]">
          Know what it takes to ship your own OAuth app <span className="text-brand">before you start.</span>
        </h1>
        <p className="mt-5 max-w-[640px] text-[16px] leading-[26px] text-ink-2 md:text-[17px] md:leading-[28px]">
          Each guide tells you how long setup takes, how long approval takes, what can block you, and which steps an agent can
          do for you. Every claim is labeled with how we know it.
        </p>
      </Frame>

      <Frame className="py-0">
        <div className="-mx-5 grid grid-cols-2 gap-px bg-line-3 md:-mx-10 md:grid-cols-4">
          {([1, 2, 3, 4] as Tier[]).map((t) => (
            <div key={t} className="bg-bg px-5 py-5 md:px-6">
              <div className="flex items-center gap-2.5">
                <TierMeter level={t} />
                <span className="font-mono text-eyebrow uppercase text-ink-4">Difficulty {t} of 4</span>
              </div>
              <div className="mt-2 text-[15px] font-medium leading-5">{TIER_LABEL[t]}</div>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-3">{TIER_HELP[t]}</p>
            </div>
          ))}
        </div>
      </Frame>

      <Suspense>
        <Library items={items} directory={COMPOSIO_DIRECTORY_COUNTS} />
      </Suspense>
    </>
  );
}

