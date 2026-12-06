# OAuth Field Guide (frontend)

How hard is it to register your own OAuth app with a provider, and get it approved, before you plug it into Composio as a custom auth config? A library of guides, a guide page, a 2-page PDF, and a live research agent that writes new guides.

## Run

Needs Node 18.18+. This machine's default Node is 16, so use the bundled Node 22:

```bash
export PATH="$HOME/.local/share/node-v22.23.5-darwin-arm64/bin:$PATH"
npm install
npm run dev        # http://localhost:3000
npm run validate   # schema + character-limit checks for data/guides/*.json
npm run db:migrate # create/upgrade the Neon tables (direct connection)
npx tsx scripts/render-pdf.tsx gmail out.pdf   # render a guide PDF in Node (dev server must be running for fonts)
```

## Layout

- `app/` routes: `/` library, `/guides/[slug]` guide, `/request` live generation (mock), `/drafts/[slug]` generated guide, `/method`.
- `data/guides/*.json` the five researched guides (schema v2). `data/catalog.ts` apps without a guide yet, with Composio managed status.
- `lib/guide.ts` the `Guide` type and `LIMITS`. `scripts/validate-guides.mjs` enforces them.
- `lib/generation/` the generation contract (`GenerationEvent`). With `NEXT_PUBLIC_GENERATOR=api` the request page reads the SSE stream from `POST /api/generate`; without it, `mockGenerate` simulates a run.
- `lib/agent/` the research agent (see below). `app/api/generate/route.ts` streams it as SSE, rate-limited per IP (`GENERATE_PER_HOUR`, default 6).
- `components/pdf/renderGuidePdf.tsx` the PDF (react-pdf, real text, QR code to the web guide).

## Schema v2 in one paragraph

Every claim is a fact `{ text, confidence, sourceIds[], quote? }` with confidence `tested | documented | community | inferred`. Sources are `{ id, url, title, type: official|forum|community|vendor, publisher, fetchedAt }`. `gates` (registration, scope, distribution, listing) each have a status `open | review | gated | n/a`. `useCases` carry their own scopes, tier and wait; the app tier is the hardest common use case. Time is split into `activeEffort` and `approvalWait`. Short fields have hard limits (tier reason 120, step title 60, step detail 140, blocker 80, fix 100) so the PDF stays scannable; long fields (`body`, `symptom`, `fixDetail`) are web-only. `openQuestions[]` lists what research couldn't confirm.

## The agent

Needs `GEMINI_API_KEY` in `.env.local` (and `NEXT_PUBLIC_GENERATOR=api`). Built on the Vercel AI SDK (`ai`, `@ai-sdk/google`). A run takes 2–3 minutes:

1. **Discover**: Gemini (`gemini-flash-latest`) with Google Search lists official docs pages and the provider's domains.
2. **Read**: the server fetches each page itself and strips it to text. Pages that need JavaScript fall back to Gemini's URL context tool (max 4). Composio's toolkit page is read too.
3. **Review**: a second search for app review, verification and partner rules, including forum threads.
4. **Write**: `gemini-pro-latest` writes a schema-v2 draft (`lib/agent/schema.ts`) citing source ids, with a verbatim quote for every documented or community claim. Over-long fields get one shortening pass, then hard truncation.
5. **Verify**: each quote is matched against the fetched page text. Claims whose quote isn't found become `inferred`; documented claims backed only by forums become `community`. The agent never marks anything `tested`; only a real setup run does (see the GitHub guide).

Models are configurable with `GEMINI_RESEARCH_MODEL` and `GEMINI_WRITER_MODEL`. Check a saved output with `npm run validate -- path/to/guide.json`.

## Saved guides (Neon Postgres)

Every finished agent run is saved and gets a permanent page at `/guides/<slug>`; it also shows in the library with an **Agent** tag. Hand-written library guides keep their slug, so an agent run for one of them is saved as `<slug>-agent`.

- **Storage**: `lib/store.ts`. With `DATABASE_URL` set it uses Neon Postgres (table `generated_guides`, guide as JSONB); without it, JSON files in `.data/generated/` (local only).
- **Driver**: `lib/db.ts` uses `pg` with a module-level pool on the pooled URL and `attachDatabasePool` from `@vercel/functions`, as Neon recommends for Vercel.
- **Schema**: `db/migrations/*.sql`, applied by `npm run db:migrate` over `DATABASE_URL_UNPOOLED`. `npm run db:import-local` copies local-file guides into the database.
- **Neon project**: linked with `neon init` (`neon.ts`, `.neon`); `neon deploy` pulls `DATABASE_URL` and friends into `.env.local`. On Vercel, set the same variables in the project settings.
