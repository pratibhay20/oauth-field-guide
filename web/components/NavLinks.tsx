"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./ui";

const LINKS = [
  { href: "/", label: "Library", match: (p: string) => p === "/" || p.startsWith("/guides") },
  { href: "/request", label: "Request", match: (p: string) => p.startsWith("/request") },
  { href: "/method", label: "Method", match: (p: string) => p.startsWith("/method") },
];

export function NavLinks() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className="ml-1 flex items-center md:ml-2" aria-label="Primary">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={cx(
            "px-1.5 font-mono text-[11px] uppercase transition-colors md:px-2 md:text-[13px]",
            l.href === "/method" && "hidden sm:inline",
            l.match(pathname) ? "text-ink" : "text-ink-3 hover:text-ink",
          )}
          aria-current={l.match(pathname) ? "page" : undefined}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
