"use client";

import { useState } from "react";
import type { Guide } from "@/lib/guide";
import { btn, cx } from "../ui";

export function GuideActions({ guide, shareUrl, className }: { guide: Guide; shareUrl?: string; className?: string }) {
  const [pdfState, setPdfState] = useState<"idle" | "working" | "error">("idle");
  const [copied, setCopied] = useState(false);

  async function downloadPdf() {
    setPdfState("working");
    try {
      // Loaded on demand so the PDF renderer never weighs down the page.
      const { renderGuidePdf } = await import("@/components/pdf/renderGuidePdf");
      const blob = await renderGuidePdf(guide, window.location.origin);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${guide.slug}-oauth-setup-guide.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setPdfState("idle");
    } catch (e) {
      console.warn("PDF generation failed", e);
      setPdfState("error");
    }
  }

  async function copyLink() {
    const url = shareUrl ?? window.location.href.split("#")[0];
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <div className={cx("no-print flex flex-wrap items-center gap-2", className)}>
      <button type="button" onClick={downloadPdf} className={btn("primary")} disabled={pdfState === "working"}>
        <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden>
          <path d="M7 1.5v8M3.5 6.2 7 9.7l3.5-3.5M2 12.5h10" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        {pdfState === "working" ? "Building PDF…" : "Download PDF"}
      </button>
      <button type="button" onClick={copyLink} className={btn("secondary")}>
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a href={guide.developerPortal} target="_blank" rel="noreferrer" className={btn("ghost")}>
        Developer portal ↗
      </a>
      {pdfState === "error" && (
        <span className="w-full font-mono text-[11px] uppercase text-t4-fg">PDF failed. Use your browser&apos;s print to PDF instead.</span>
      )}
    </div>
  );
}
