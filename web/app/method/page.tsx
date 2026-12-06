import type { Metadata } from "next";
import Link from "next/link";
import { TIER_LABEL, type Confidence, type Tier } from "@/lib/guide";
import { CONFIDENCE_COPY, ConfidenceBadge, Eyebrow, Frame, OwnerTag, TierBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Method", description: "How guides are researched, rated and labeled." };

const TIERS: { t: Tier; what: string; example: string }[] = [
  { t: 1, what: "You register the app and any user can authorize it right away. No provider review.", example: "GitHub OAuth App, Notion public connection" },
  { t: 2, what: "Works in your own account or workspace immediately. Other users or workspaces need distribution settings, a review or a marketplace listing.", example: "Slack distribution and Marketplace" },
  { t: 3, what: "Before real users can connect you verify a domain, brand or company, or pass a paid third-party security assessment.", example: "Gmail restricted scopes (CASA)" },
  { t: 4, what: "The useful APIs sit behind a partner program, contract, paid tier or case-by-case approval you can't complete on your own.", example: "LinkedIn Community Management API" },
];

export default function MethodPage() {
  return (
    <>
      <Frame top={false} className="pb-12 pt-14 md:pt-20">
        <Eyebrow>Method</Eyebrow>
        <h1 className="mt-5 max-w-[820px] text-[36px] font-normal leading-[1.1] tracking-[-0.025em] md:text-[48px]">
          How a guide is made, and how far <span className="text-brand">to trust each line.</span>
        </h1>
        <p className="mt-5 max-w-[640px] text-[16px] leading-[26px] text-ink-2">
          A provider OAuth app is the registration your users approve on the consent screen. Composio can lend you its own app
          for many toolkits. When it can&apos;t, or when you want your name on the consent screen, your own scopes or your own
          rate limits, you register one yourself. These guides cover that path.
        </p>
      </Frame>

      <Frame className="py-12">
        <h2 className="text-[26px] font-normal tracking-[-0.02em]">Tiers rank what gates you</h2>
        <p className="mt-2 max-w-[640px] text-[15px] leading-6 text-ink-3">
          Step count says little about difficulty. What matters is who has to say yes before your users can connect.
        </p>
        <ul className="mt-6 border-l border-t border-line-2 bg-surface">
          {TIERS.map(({ t, what, example }) => (
            <li key={t} className="grid grid-cols-1 gap-3 border-b border-r border-line-2 p-5 md:grid-cols-[260px_minmax(0,1fr)_260px] md:gap-6">
              <div>
                <TierBadge level={t} short />
                <div className="mt-2 text-[16px] font-medium">{TIER_LABEL[t]}</div>
              </div>
              <p className="text-[14px] leading-[22px] text-ink-2">{what}</p>
              <p className="font-mono text-[11px] uppercase leading-[18px] text-ink-4">e.g. {example}</p>
            </li>
          ))}
        </ul>
      </Frame>

      <Frame className="py-12">
        <h2 className="text-[26px] font-normal tracking-[-0.02em]">Every claim carries a label</h2>
        <ul className="mt-6 grid grid-cols-1 gap-px bg-line-3 md:grid-cols-4">
          {(["tested", "documented", "community", "inferred"] as Confidence[]).map((c) => (
            <li key={c} className="bg-bg p-5">
              <ConfidenceBadge c={c} />
              <p className="mt-3 text-[14px] leading-[22px] text-ink-2">{CONFIDENCE_COPY[c].help}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-[700px] text-[14px] leading-[22px] text-ink-3">
          Library guides were compiled from official provider docs and Composio&apos;s docs on 2026-12-06. Only steps we actually
          ran are marked tested: on 2026-12-06 the GitHub guide was followed end to end, from registering an OAuth App to a working
          Composio connection. Time estimates are inferred unless the provider publishes a number or we timed a real run.
        </p>
      </Frame>

      <Frame className="py-12">
        <h2 className="text-[26px] font-normal tracking-[-0.02em]">Every step has an owner</h2>
        <div className="mt-6 grid grid-cols-1 gap-px bg-line-3 md:grid-cols-3">
          <div className="bg-bg p-5">
            <OwnerTag owner="agent" />
            <p className="mt-3 text-[14px] leading-[22px] text-ink-2">
              Reading docs, mapping tools to scopes, drafting descriptions, privacy text, scope justifications and review
              answers.
            </p>
          </div>
          <div className="bg-bg p-5">
            <OwnerTag owner="agent+you" />
            <p className="mt-3 text-[14px] leading-[22px] text-ink-2">
              Form filling in a developer console while you&apos;re signed in. You review and submit.
            </p>
          </div>
          <div className="bg-bg p-5">
            <OwnerTag owner="you" />
            <p className="mt-3 text-[14px] leading-[22px] text-ink-2">
              Sign-in and 2FA, accepting terms, DNS and company verification, payments, recording demo videos, handling secrets.
            </p>
          </div>
        </div>
        <Link href="/" className="mt-8 inline-block font-mono text-[12px] uppercase text-brand hover:underline">
          Browse the library →
        </Link>
      </Frame>
    </>
  );
}
