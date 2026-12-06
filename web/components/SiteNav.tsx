import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { NavLinks } from "./NavLinks";
import { ArrowRight, btn } from "./ui";

export function SiteNav() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line-solid bg-surface">
      <div className="mx-auto flex h-[53px] max-w-page items-center gap-4 px-5 md:px-10">
        <Link href="/" className="flex items-center gap-2.5" aria-label="OAuth Field Guide home">
          <Wordmark />
        </Link>
        <span aria-hidden className="hidden h-4 w-px bg-line-3 md:block" />
        <NavLinks />
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/request" className={btn("primary", "sm") + " hidden sm:inline-flex"}>
            Generate a guide <ArrowRight />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden className="text-ink">
        <rect x="0.5" y="0.5" width="17" height="17" fill="none" stroke="currentColor" />
        <rect x="4" y="4" width="4" height="4" fill="currentColor" />
        <rect x="10" y="10" width="4" height="4" fill="var(--brand-block)" />
      </svg>
      <span className="font-mono text-[13px] uppercase tracking-[0.02em] text-ink">
        OAuth<span className="text-ink-4">/</span>
        <span className="hidden sm:inline">Field Guide</span>
        <span className="sm:hidden">FG</span>
      </span>
    </span>
  );
}
