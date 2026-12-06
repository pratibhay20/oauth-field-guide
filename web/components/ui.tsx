import type { ReactNode } from "react";
import type { Confidence, Owner, Tier } from "@/lib/guide";
import { TIER_LABEL } from "@/lib/guide";
import type { LogoData } from "@/lib/icons";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/* ── Buttons ─────────────────────────────────────────────── */

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 font-mono text-[13px] uppercase tracking-[-0.01em] transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap";

export function btn(kind: "primary" | "secondary" | "ghost" = "primary", size: "md" | "sm" = "md") {
  const sz = size === "md" ? "h-11 px-5" : "h-8 px-3 text-[12px]";
  if (kind === "primary") return cx(BTN_BASE, sz, "bg-inverse text-inverse-fg hover:bg-brand-block hover:text-white");
  if (kind === "secondary")
    return cx(BTN_BASE, sz, "bg-surface text-ink border border-line-strong hover:border-ink");
  return cx(BTN_BASE, sz, "text-ink-2 hover:text-ink");
}

/* ── Labels ──────────────────────────────────────────────── */

export function Eyebrow({ children, square = true, className }: { children: ReactNode; square?: boolean; className?: string }) {
  return (
    <div className={cx("flex items-center gap-2 font-mono text-[13px] uppercase text-brand-soft", className)}>
      {square && <span aria-hidden className="inline-block h-1.5 w-1.5 bg-brand-soft" />}
      <span>{children}</span>
    </div>
  );
}

export function MonoLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("font-mono text-eyebrow uppercase text-ink-4", className)}>{children}</div>;
}

/* ── Tier ────────────────────────────────────────────────── */

const TIER_CLASSES: Record<Tier, string> = {
  1: "bg-t1-bg text-t1-fg border-t1-line",
  2: "bg-t2-bg text-t2-fg border-t2-line",
  3: "bg-t3-bg text-t3-fg border-t3-line",
  4: "bg-t4-bg text-t4-fg border-t4-line",
};
const TIER_SOLID: Record<Tier, string> = { 1: "bg-t1-solid", 2: "bg-t2-solid", 3: "bg-t3-solid", 4: "bg-t4-solid" };

export function TierMeter({ level, className }: { level: Tier; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-[3px]", className)} aria-hidden>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={cx("h-[7px] w-[7px]", i <= level ? TIER_SOLID[level] : "bg-line-3")} />
      ))}
    </span>
  );
}

export function TierBadge({ level, short = false, className }: { level: Tier; short?: boolean; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 border px-2 py-[3px] font-mono text-badge uppercase",
        TIER_CLASSES[level],
        className,
      )}
      title={`Tier ${level}: ${TIER_LABEL[level]}`}
    >
      <TierMeter level={level} />
      <span>{short ? `Tier ${level}` : `Tier ${level} · ${TIER_LABEL[level]}`}</span>
    </span>
  );
}

/* ── Confidence ──────────────────────────────────────────── */

export const CONFIDENCE_COPY: Record<Confidence, { label: string; help: string }> = {
  tested: { label: "Tested", help: "An agent or person ran this and saw the result." },
  documented: { label: "Documented", help: "Stated in official docs. Source linked." },
  community: { label: "Community", help: "Reported by developers in forums or write-ups, not official docs." },
  inferred: { label: "Inferred", help: "Our reasoning from indirect evidence. Check before relying on it." },
};

export function ConfidenceBadge({ c, className }: { c: Confidence; className?: string }) {
  const style =
    c === "tested"
      ? "bg-t1-bg text-t1-fg border-t1-line"
      : c === "documented"
        ? "bg-transparent text-t2-fg border-t2-line"
        : c === "community"
          ? "bg-transparent text-t3-fg border-t3-line"
          : "bg-transparent text-ink-3 border-dashed border-line-strong";
  return (
    <span
      className={cx("inline-flex items-center gap-1.5 border px-1.5 py-[2px] font-mono text-badge uppercase", style, className)}
      title={CONFIDENCE_COPY[c].help}
    >
      <ConfidenceGlyph c={c} />
      {CONFIDENCE_COPY[c].label}
    </span>
  );
}

export function ConfidenceGlyph({ c }: { c: Confidence }) {
  if (c === "tested")
    return (
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden>
        <path d="M1.5 5.2 4 7.6 8.6 2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  if (c === "community")
    return (
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden>
        <path d="M1.2 1.5h7.6v5H4.6L2.4 8.6V6.5H1.2z" fill="none" stroke="currentColor" strokeWidth="1.1" />
      </svg>
    );
  if (c === "documented")
    return (
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden>
        <rect x="1.5" y="1" width="7" height="8" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M3.3 3.8h3.4M3.3 6h3.4" stroke="currentColor" strokeWidth="1.1" />
      </svg>
    );
  return (
    <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden>
      <circle cx="5" cy="5" r="4.2" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="1.6 1.2" />
      <path d="M3.7 3.9a1.3 1.3 0 1 1 1.9 1.1c-.4.2-.6.5-.6.9v.3" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="5" cy="7.6" r=".55" fill="currentColor" />
    </svg>
  );
}

/* ── Owner ───────────────────────────────────────────────── */

export function OwnerTag({ owner, className }: { owner: Owner; className?: string }) {
  if (owner === "agent")
    return (
      <span className={cx("inline-flex items-center bg-inverse px-1.5 py-[2px] font-mono text-badge uppercase text-inverse-fg", className)}>
        Agent
      </span>
    );
  if (owner === "you")
    return (
      <span className={cx("inline-flex items-center border border-ink px-1.5 py-[1px] font-mono text-badge uppercase text-ink", className)}>
        You
      </span>
    );
  return (
    <span className={cx("inline-flex items-stretch font-mono text-badge uppercase", className)}>
      <span className="bg-inverse px-1.5 py-[2px] text-inverse-fg">Agent</span>
      <span className="border border-l-0 border-ink px-1.5 py-[1px] text-ink">+ You</span>
    </span>
  );
}

/* ── Managed status ──────────────────────────────────────── */

export function ManagedTag({ status, className }: { status: "available" | "not-available" | "unknown"; className?: string }) {
  const text = status === "available" ? "Composio managed" : status === "not-available" ? "Bring your own app" : "Managed: unknown";
  return (
    <span className={cx("inline-flex items-center gap-1.5 font-mono text-badge uppercase text-ink-3", className)}>
      <span
        aria-hidden
        className={cx(
          "inline-block h-[6px] w-[6px] rounded-full",
          status === "available" ? "bg-t1-solid" : status === "not-available" ? "bg-ink-4" : "border border-ink-4",
        )}
      />
      {text}
    </span>
  );
}

/* ── Logo ────────────────────────────────────────────────── */

export function AppLogo({ logo, size = 32, className }: { logo: LogoData; size?: number; className?: string }) {
  if (logo.path) {
    return (
      <svg
        role="img"
        aria-label={`${logo.title} logo`}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        className={cx("shrink-0", className)}
        style={{ color: logo.hex ? `#${logo.hex}` : undefined }}
      >
        <path d={logo.path} fill="currentColor" className={logo.hex && isDark(logo.hex) ? "dark:fill-[var(--ink)]" : undefined} />
      </svg>
    );
  }
  const initials = logo.title
    .replace(/[^A-Za-z0-9 ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-label={`${logo.title} logo`}
      role="img"
      className={cx("inline-flex shrink-0 items-center justify-center font-mono font-medium text-white", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), background: logo.hex ? `#${logo.hex}` : "var(--ink-3)" }}
    >
      {initials}
    </span>
  );
}

function isDark(hex: string) {
  const n = parseInt(hex, 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 40;
}

/* ── Inline code in prose ────────────────────────────────── */

export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <span className={cx("prose-code", className)}>
      {parts.map((p, i) =>
        p.startsWith("`") && p.endsWith("`") ? (
          <code key={i}>{p.slice(1, -1)}</code>
        ) : p.startsWith("**") && p.endsWith("**") && p.length > 4 ? (
          <strong key={i} className="font-medium text-ink">
            {p.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </span>
  );
}

/* ── Page frame (1240px column with rails) ───────────────── */

export function Frame({ children, className, top = true }: { children: ReactNode; className?: string; top?: boolean }) {
  return (
    <div className={cx("mx-auto w-full max-w-page border-x border-line-3 px-5 md:px-10", top && "border-t", className)}>
      {children}
    </div>
  );
}

export function ArrowRight({ className }: { className?: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" className={className} aria-hidden>
      <path d="M1 6h9M6.5 2.5 10 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
