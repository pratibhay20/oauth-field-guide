"use client";

import { useEffect, useState } from "react";
import { cx } from "../ui";

export type TocItem = { id: string; label: string; depth?: 0 | 1 };

export function GuideToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -65% 0px", threshold: 0 },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);

  return (
    <>
      {/* Mobile: horizontal jump bar */}
      <nav
        aria-label="On this page"
        className="no-print sticky top-[53px] z-30 flex gap-1 overflow-x-auto border-b border-line-3 bg-bg/95 px-5 py-2 backdrop-blur-[2px] lg:hidden"
      >
        {items
          .filter((i) => !i.depth)
          .map((i) => (
            <a
              key={i.id}
              href={`#${i.id}`}
              className={cx(
                "shrink-0 px-2 py-1 font-mono text-[11px] uppercase",
                active === i.id ? "bg-inverse text-inverse-fg" : "text-ink-3",
              )}
            >
              {i.label}
            </a>
          ))}
      </nav>

      {/* Desktop: sticky rail */}
      <aside className="no-print hidden w-[240px] shrink-0 border-r border-line-3 lg:block">
        <nav aria-label="On this page" className="sticky top-[53px] max-h-[calc(100vh-53px)] overflow-y-auto px-8 py-10">
          <div className="font-mono text-eyebrow uppercase text-ink-4">On this page</div>
          <ul className="mt-3">
            {items.map((i) => (
              <li key={i.id}>
                <a
                  href={`#${i.id}`}
                  className={cx(
                    "block py-[5px] text-[13.5px] leading-[18px] transition-colors",
                    i.depth ? "pl-3 text-[12.5px]" : "",
                    active === i.id ? "text-brand-soft" : i.depth ? "text-ink-4 hover:text-ink" : "text-ink-2 hover:text-ink",
                  )}
                >
                  {i.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  );
}
