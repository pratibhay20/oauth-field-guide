import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllGuides, getGuide } from "@/lib/guides";
import { getStore, safeSlug } from "@/lib/store";
import { getLogo } from "@/lib/icons";
import { TIER_LABEL, type Guide } from "@/lib/guide";
import { GuideView } from "@/components/guide/GuideView";

/** Library guides are prebuilt; agent-generated ones render on demand from the store. */
export function generateStaticParams() {
  return getAllGuides().map((g) => ({ slug: g.slug }));
}
export const dynamicParams = true;
export const revalidate = 60;

async function load(slug: string): Promise<Guide | undefined> {
  const library = getGuide(slug);
  if (library) return library;
  try {
    return (await getStore().get(safeSlug(slug)))?.guide;
  } catch (e) {
    console.error("[guides] store read failed", e);
    return undefined;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = await load(slug);
  if (!g) return {};
  return {
    title: `${g.name} OAuth app setup`,
    description: `Tier ${g.tier.level} (${TIER_LABEL[g.tier.level]}). ${g.verdict}`,
    ...(g.origin === "generated" ? { robots: { index: false } } : {}),
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await load(slug);
  if (!guide) notFound();
  return <GuideView guide={guide} logo={getLogo(guide.logo.simpleIcons, guide.name, guide.logo.color)} />;
}
