import type { Metadata } from "next";
import { DraftGuide } from "@/components/guide/DraftGuide";

export const metadata: Metadata = { title: "Generated guide", robots: { index: false } };

export default async function DraftPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <DraftGuide slug={slug} />;
}
