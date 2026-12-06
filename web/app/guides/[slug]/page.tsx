import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllGuides, getGuide } from "@/lib/guides";
import { getLogo } from "@/lib/icons";
import { TIER_LABEL } from "@/lib/guide";
import { GuideView } from "@/components/guide/GuideView";

export function generateStaticParams() {
  return getAllGuides().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  return {
    title: `${g.name} OAuth app setup`,
    description: `Tier ${g.tier.level} (${TIER_LABEL[g.tier.level]}). ${g.verdict}`,
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();
  return <GuideView guide={guide} logo={getLogo(guide.logo.simpleIcons, guide.name, guide.logo.color)} />;
}
