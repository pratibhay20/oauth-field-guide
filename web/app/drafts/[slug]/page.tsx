import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DraftGuide } from "@/components/guide/DraftGuide";
import { getStore, safeSlug } from "@/lib/store";

export const metadata: Metadata = { title: "Generated guide", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Saved guides live at /guides/[slug]; this page only shows unsaved, tab-only drafts. */
export default async function DraftPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const saved = await getStore()
    .get(safeSlug(slug))
    .catch(() => null);
  if (saved) redirect(`/guides/${saved.guide.slug}`);
  return <DraftGuide slug={slug} />;
}
