"use client";

import { useState } from "react";
import { cx } from "../ui";

export function CopyValue({ value, dark, className }: { value: string; dark?: boolean; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard blocked; the value stays selectable */
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className={cx(
        "shrink-0 px-3 py-1.5 font-mono text-[10px] uppercase transition-colors",
        dark ? "text-white/50 hover:text-white" : "text-ink-4 hover:text-ink",
        className,
      )}
      aria-label="Copy value"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
