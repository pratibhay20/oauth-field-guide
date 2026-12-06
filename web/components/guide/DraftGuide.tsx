"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Guide } from "@/lib/guide";
import { DRAFT_KEY } from "@/lib/generation";
import { GuideView } from "./GuideView";
import { btn } from "../ui";

export function DraftGuide({ slug }: { slug: string }) {
  const [guide, setGuide] = useState<Guide | null | undefined>(undefined);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY(slug));
      setGuide(raw ? (JSON.parse(raw) as Guide) : null);
    } catch {
      setGuide(null);
    }
  }, [slug]);

  if (guide === undefined) return <div className="mx-auto min-h-[60vh] max-w-page border-x border-line-3" />;

  if (guide === null)
    return (
      <div className="mx-auto max-w-page border-x border-line-3 px-5 py-20 md:px-10">
        <div className="font-mono text-eyebrow uppercase text-ink-4">Draft not found</div>
        <h1 className="mt-3 text-[32px] font-normal leading-tight tracking-[-0.02em]">This generated guide isn&apos;t in this browser.</h1>
        <p className="mt-3 max-w-[560px] text-[15px] leading-6 text-ink-3">
          Generated guides are kept in this browser tab only until saving is added. Generate it again to see it.
        </p>
        <Link href={`/request?app=${encodeURIComponent(slug.replace(/-/g, " "))}`} className={btn("primary") + " mt-6"}>
          Generate again
        </Link>
      </div>
    );

  return <GuideView guide={guide} logo={{ path: null, hex: "3a3a3a", title: guide.name }} />;
}
