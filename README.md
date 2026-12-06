# OAuth Field Guide

**How hard is it to get your own OAuth app approved, before you plug it into Composio?**

A developer building an agent on Composio often needs their own OAuth app: Composio has no managed app for the toolkit, or they want their own name on the consent screen, their own scopes, or their own rate limits. This project tells them, per app, how hard that is, how long it takes, what can block them, and which steps an agent can do for them.

| | |
|---|---|
| **Live site** | DEPLOY_URL |
| **Try the agent** | DEPLOY_URL/request (type any app, e.g. "Zoom" or "zoom.us") |
| **Guide tested end to end** | [GitHub](DEPLOY_URL/guides/github) |
| **Hardest guide** | [Gmail](DEPLOY_URL/guides/gmail) (verification plus a paid security assessment) |
| **Agent-written guide** | [Asana](DEPLOY_URL/guides/asana) |
| **Source** | https://github.com/pratibhay20/oauth-field-guide |

This is an independent project, not an official Composio page.

---

## What I learned about the problem

- **The form is the easy part.** Registering an OAuth app takes minutes almost everywhere. What decides whether you launch this week or in three months is **who has to say yes**: nobody (GitHub), a light review (Slack), a domain check plus a paid security assessment (Gmail's restricted scopes), or a partner program (LinkedIn).
- **Waiting and working are different costs.** "Gmail takes 6–16 weeks" hides that only about an hour of it is your work. Developers plan around the wait, so the guides show the two separately.
- **Difficulty depends on what you ask for.** Gmail send-only needs light verification; reading mail needs a security assessment. So each guide rates its common use cases separately, and the app's difficulty is the hardest one most builders need.
- **This matters at Composio's scale.** On 2026-12-06 Composio's managed-auth directory listed 139 toolkits with a managed app and 548 where you bring your own. For those 548, this setup is the first thing a developer hits.

## What I built

1. **A library of guides.** Five hand-written guides chosen to cover all four difficulty levels (GitHub, Notion, Slack, Gmail, LinkedIn), plus every guide the agent has written. Apps without a guide link straight to the agent.
2. **A guide page** that answers in the first screen: difficulty, your effort, approval wait, and whether you can test before approval. Below that: what needs approval, use cases, who does what, steps, blockers, scopes, and how to connect the app to Composio. Details are folded away so it stays scannable.
3. **A 2-page PDF** (3 for Gmail) to share: an at-a-glance page and a one-line-per-step checklist, with a QR code back to the web guide.
4. **A live research agent** that writes a guide for any app in 2–3 minutes and saves it at a permanent, shareable link. Mush, a small mushroom, shows what it's doing while you wait.

## Key decisions

- **Difficulty = who must approve you, not step count.** Four levels: 1 no approval needed, 2 approval to go public, 3 verification required, 4 partner access required.
- **Effort and approval wait are separate numbers**, everywhere, including two separate bars in the PDF.
- **Every claim carries a label:** tested (we ran it), documented (an official page says so), community (only forums say so), or inferred (our reasoning). Each claim links to its sources, and what we couldn't confirm is listed as open questions.
- **Agent vs. you on every step.** The agent reads docs, picks scopes, drafts text and fills forms; you handle sign-in, terms, payments, DNS and secrets.
- **Short, capped fields.** Early feedback was "too text heavy", so short fields have hard character limits (step title 60, blocker 80, fix 100), enforced by a validator. Long explanations live only on the web page.
- **Every guide ends in Composio:** creating a custom auth config with your client ID and secret.

## How the agent works

Built with the Vercel AI SDK and Gemini, streamed to the page as it works.

1. **Search:** Gemini with Google Search finds the provider's official OAuth docs.
2. **Read:** our server downloads each page itself and turns it into text. Pages that need JavaScript go through Gemini's URL reader. Composio's toolkit page is read too.
3. **Review rules:** a second search for app review, verification, partner programs and forum reports of real wait times.
4. **Write:** Gemini writes the guide from **only those pages**, citing them, with an exact quote for every documented claim.
5. **Verify:** plain code, not AI, looks for each quote in the downloaded page. A quote that isn't there downgrades the claim to inferred; a claim backed only by forums becomes community. The agent can never mark anything tested.

Finished guides are saved to Neon Postgres. The run is capped per visitor so a public site can't exhaust the API key.

## How I checked the guidance

- **A real end-to-end test (GitHub).** We followed the GitHub guide: registered an OAuth app, created a Composio custom auth config from it, approved the consent screen (it showed our app's name, not Composio's), and ran a real GitHub action through it. Hands-on time was about 8 minutes, against the guide's 10–30. Seven steps are now marked tested and the estimate was updated. Full write-up: [docs/verification/github-2026-12-06.md](docs/verification/github-2026-12-06.md).
- **Checked against Composio's own API.** The GitHub redirect URI and default scopes in the guide match what Composio's toolkit API returns.
- **Agent runs, quotes matched to their source:**

  | App | Quotes matched |
  |---|---|
  | Linear | 34 of 34 |
  | Asana | 27 of 29 |
  | Spotify | 25 of 28 |
  | Discord | 23 of 24 |

- **Things I corrected along the way:**
  - The Slack Marketplace use case was rated difficulty 3; I changed it to 2, since it's a review, not verification.
  - Gmail send-only waits about 2 weeks, since Google says 10 business days.
  - The agent first rated Spotify difficulty 1 because it treated "letting other users connect" as optional. I changed its instructions: for an agent product, your customers connecting is the point. It now rates Spotify 4 (going public needs a business with 250k monthly users).
  - The agent sometimes left out the "connect to Composio" step, so the pipeline now adds it.
  - The PDF of an agent guide wrongly said "demo output"; fixed.
- **What I couldn't verify:** most providers don't publish review times. Those estimates (for example LinkedIn's 1–8 weeks) are marked inferred and listed as open questions in each guide.

## Limitations

- **Only GitHub has been tested end to end.** Everything else is documented or inferred.
- **The agent is not deterministic.** The same app can get a different difficulty on another run, and agent guides aren't reviewed by a person (the page says so).
- **Matching a quote isn't proof of the conclusion.** It shows the quote is on the page, not that the model reasoned correctly from it.
- **Some sites can't be read.** Pages that block automated readers are skipped (for example Discord's help centre and Reddit), and the log says so.
- **Re-generating an app overwrites its saved guide.** There's no version history.
- **The rate limit is in-memory**, per server instance. There are no user accounts, and "Email me when ready" is UI only.
- **Five hand-written guides, not 100.** The agent covers the rest on demand.

## Run it locally

```bash
cd web
npm install
cp .env.example .env.local   # then fill in the values
npm run db:migrate           # creates the Neon table
npm run dev                  # http://localhost:3000
```

Needs Node 18.18+. More detail (layout, schema, agent internals): [web/README.md](web/README.md). Design research: [DESIGN_NOTES.md](DESIGN_NOTES.md).

**Stack:** Next.js 15 · React 19 · Tailwind · Vercel AI SDK + Gemini (with Google Search) · Neon Postgres · react-pdf.
