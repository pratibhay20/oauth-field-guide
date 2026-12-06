import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="no-print border-t border-line-solid bg-surface">
      <div className="mx-auto flex max-w-page flex-col gap-6 px-5 py-10 md:flex-row md:items-start md:justify-between md:px-10">
        <div className="max-w-md">
          <div className="font-mono text-[13px] uppercase text-ink">OAuth/Field Guide</div>
          <p className="mt-2 text-[13px] leading-5 text-ink-3">
            An independent take-home project, not an official Composio page. Guides are compiled from providers&apos; public
            documentation and Composio&apos;s public docs. Check the cited sources before you rely on a claim.
          </p>
        </div>
        <div className="flex gap-12 font-mono text-[12px] uppercase">
          <div className="flex flex-col gap-2">
            <span className="text-ink-4">Guides</span>
            <Link href="/" className="text-ink-2 hover:text-ink">Library</Link>
            <Link href="/request" className="text-ink-2 hover:text-ink">Request a guide</Link>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-ink-4">About</span>
            <Link href="/method" className="text-ink-2 hover:text-ink">Method</Link>
            <a href="https://docs.composio.dev/toolkits/managed-auth" className="text-ink-2 hover:text-ink" target="_blank" rel="noreferrer">
              Composio docs ↗
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
