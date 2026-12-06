# 🧭 OAuth Field Guide

**Know how hard an app's OAuth approval is before you start, not three weeks in.**

| | |
|---|---|
| **Live site** | [https://oauth-field-guide-f5bu.vercel.app](https://oauth-field-guide-f5bu.vercel.app) |
| **Try the agent** | [https://oauth-field-guide-f5bu.vercel.app/request](https://oauth-field-guide-f5bu.vercel.app/request) (type any app, e.g. "Zoom") |
| **Guide I tested end to end** | [GitHub](https://oauth-field-guide-f5bu.vercel.app/guides/github) |
| **Hardest guide** | [Gmail](https://oauth-field-guide-f5bu.vercel.app/guides/gmail) |
| **Guide written by the agent** | [Asana](https://oauth-field-guide-f5bu.vercel.app/guides/asana) |
| **Source** | https://github.com/pratibhay20/oauth-field-guide |

*An independent project, not an official Composio page.*

---

## 👨‍💻 Meet Karthikeyan

> **Karthikeyan, 27, backend developer at a 6-person startup.**
> His team is building a sales assistant agent on Composio. It needs to read a customer's Gmail and draft replies.
>
> In testing, Composio's own Gmail app works fine. But for launch his lead wants the customer to see **their** company name on the Google consent screen, not Composio's. So Karthikeyan has to create and get approval for the startup's own Google OAuth app.
>
> **What he wants:** "Tell me what I'm in for, so I can give my lead a launch date."
>
> **What he knows about Google's app verification:** nothing yet.

He's not lazy and he's not junior. The problem is that **nobody tells you up front how hard this is.** Every provider has its own rules, spread across five doc pages and a dozen forum threads, and the part that decides your launch date (who has to approve you) is usually buried at the bottom.

This isn't a rare case. On 2026-12-06 Composio's directory listed **139 apps with a Composio-managed OAuth app and 548 where developers bring their own.** For those 548, this setup is the first thing a developer hits.

---

## 😩 His journey today, without a guide

```mermaid
journey
    title Karthikeyan sets up Gmail OAuth without a guide
    section Week 1
      Reads docs: 2: Karthikeyan
      Creates project: 3: Karthikeyan
      Picks readonly: 4: Karthikeyan
      Builds feature: 5: Karthikeyan
    section Week 2 to 3
      Unverified warning: 1: Karthikeyan
      Restricted scope: 1: Karthikeyan
      Security audit: 1: Karthikeyan
    section Week 3 to 19
      Policy and video: 2: Karthikeyan
      Video rejected: 1: Karthikeyan
      Waits on Google: 1: Karthikeyan
```

| | What happens | His time | Mood |
|---|---|---|---|
| 1 | Googles "Gmail OAuth app". Opens 12 tabs: Google's docs, Stack Overflow, a 2021 blog post that's out of date. | ~1 day | 😕 |
| 2 | Creates the project, picks `gmail.readonly` because reading sounds safer than sending. | ~2 hours | 🙂 |
| 3 | Builds the feature. Works for him and a few test users. Tells his lead "almost done". | a few days | 😄 |
| 4 | First real customer sees **"Google hasn't verified this app"** and backs out. | | 😟 |
| 5 | Digs in and finds `gmail.readonly` is a *restricted* scope: full verification **plus a paid yearly security assessment** from a third-party lab. | ~half a day | 😫 |
| 6 | Writes a privacy policy section, verifies the domain, records a demo video, writes scope justifications. Video gets rejected once. | 3–10 days, spread over weeks | 😩 |
| 7 | Waits on Google. Launch moves from "next sprint" to "next quarter". | 6–16 weeks of waiting | 😤 |

**The pain points:**

1. **🙈 The real blocker shows up last.** He finds out about the security assessment in week 2 or 3, *after* building. Everything before that was planned on a wrong assumption.
2. **⏰ The approval clock starts late.** Google's 6–16 week wait could have run while he built. Instead it starts in week 3.
3. **🔁 Rework.** A wider scope than needed, a demo video that misses what reviewers look for, a privacy policy that doesn't mention Google user data. Each one is another round with the reviewer.
4. **🧩 He does it all alone.** Reading, form-filling and drafting are things an agent could do, but nobody has told him which parts.
5. **🤷 No date to give his lead.** "It depends on Google" is the only honest answer he has.

*Times in this section are my estimates for a typical first-timer, built from Google's published timelines and the Gmail guide's own numbers. They aren't measured.*

---

## 😊 What I built: his journey with the Field Guide

```mermaid
journey
    title Karthikeyan sets up Gmail OAuth with the Field Guide
    section Day 1
      Reads first screen: 4: Karthikeyan
      Compares use cases: 4: Karthikeyan
      Shares launch date: 5: Karthikeyan
      Starts review: 4: Karthikeyan, Agent
    section Weeks 1 to 2
      Agent drafts docs: 5: Agent
      Sign-in and DNS: 3: Karthikeyan
      Builds feature: 5: Karthikeyan
    section Launch
      Connects Composio: 5: Karthikeyan
      Ships send-only: 5: Karthikeyan
```

**Here's where each piece of the product comes in:**

| Pain point | What the Field Guide does | Where |
|---|---|---|
| 🙈 The blocker shows up last | The **first screen** answers it: difficulty (1–4), his hands-on effort, the approval wait, and whether he can test before approval. For Gmail: *difficulty 3, verification plus a paid security assessment.* | Guide page |
| ⏰ The clock starts late | **Use cases rated separately.** Send-only waits ~2 weeks; reading mail waits 6–16. He can ship send-only first and start the long review on day 1. | Guide page |
| 🔁 Rework | **Steps and blockers** list the common rejections (scope too wide, demo video missing the consent screen, privacy policy gaps) with the fix for each. | Guide page |
| 🧩 He does it alone | Every step is marked **🤖 agent**, **🧑 you**, or both. The agent picks scopes, drafts text and fills forms. He handles sign-in, terms, payments, DNS and secrets. | Guide page |
| 🤷 No date for his lead | A **2-page PDF** with the effort and wait as two separate bars. He forwards it, and his lead can read it in two minutes. | PDF |
| 🔎 His app has no guide yet | The **research agent** writes one for any app in 2–3 minutes, with a link he can share. Mush 🍄, a small mushroom, shows what it's doing while he waits. | `/request` |
| 🔌 Then what? | Every guide ends with **connecting the app to Composio** (a custom auth config with his client ID and secret) and a test connection. | Guide page |

The library has five hand-written guides covering all four difficulty levels (GitHub, Notion, Slack, Gmail, LinkedIn), plus every guide the agent has written.

---

## 📈 Impact

| For Karthikeyan | Without a guide | With the Field Guide |
|---|---|---|
| ⏱️ Time to know how hard it is | 1–3 weeks (found by hitting it) | **~2 minutes** (first screen) |
| 📚 Research time | ~1–2 days of reading docs and forums | **~30 minutes** reading one guide |
| 🗓️ When Google's review starts | Week 2–3 | **Day 1** |
| 🚀 Time to first launch | ~9–19 weeks | **~2 weeks** (send-only), 6–16 weeks for reading |
| 🔁 Rounds of rework | Likely 1–3 | Fewer: known blockers are listed up front |
| 🧠 Mental load | Tracks everything himself, keeps checking forums | Knows his steps, the agent's steps, and what's left |
| 😊 Mood | 😤 | 🙂 |

The guide can't make Google review faster. What it does is **move the bad news to minute one**, so Karthikeyan plans around the wait instead of being surprised by it.

For a simple app the saving is smaller but real. **I measured GitHub: about 8 minutes** from a blank form to a working Composio connection, following the guide.

*Apart from the GitHub measurement, these are estimates.*

### Value vs. effort

```mermaid
quadrantChart
    title Developer effort vs value
    x-axis Low effort --> High effort
    y-axis Low value --> High value
    quadrant-1 Worth it but costly
    quadrant-2 Sweet spot
    quadrant-3 Low priority
    quadrant-4 Time sink
    Gmail by hand: [0.85, 0.25]
    Gmail with guide: [0.4, 0.78]
    GitHub by hand: [0.3, 0.55]
    GitHub with guide: [0.1, 0.9]
```

*Effort is his hands-on time and context switching. Value is how soon he can ship and how sure he is of the date.* Doing Gmail by hand lands in the time sink. The guide moves both apps to the sweet spot, and the hardest app moves the furthest.

---

## 🛠️ Key decisions

- **I rate difficulty by who has to approve you, not by the number of steps.** Registering an app takes minutes almost everywhere. What decides your launch date is whether nobody (GitHub), a light review (Slack), a verification (Gmail) or a partner program (LinkedIn) stands in the way. So there are four levels, one per kind of gatekeeper.
- **I show effort and waiting separately.** "Gmail takes 6–16 weeks" sounds like a lot of work. Most of it is waiting. Developers plan the two differently, so every guide shows two numbers.
- **I rate each use case on its own.** Gmail send-only and Gmail read are very different. Without this, Karthikeyan wouldn't see that he can ship part of his feature in two weeks.
- **I tell you how much to trust each claim.** Each one is labelled *tested* (I ran it), *documented* (an official page says so), *community* (only forums say so) or *inferred* (my reasoning), and links to its source. What I couldn't confirm is listed as an open question. A guide that sounds sure but is wrong is worse than no guide.
- **I split every step between the agent and you.** It's an agent company's audience, so the useful question is "what can I hand off?" Sign-in, terms, payments, DNS and secrets always stay with the person.
- **I kept it short.** Early feedback on the design was "too text heavy", so short fields have hard character limits that a validator checks. The long explanations are folded away on the web page.
- **Every guide ends in Composio.** The goal isn't an approved app, it's a working connection.

---

## 🤖 How the agent works

Built with the Vercel AI SDK and Gemini, streamed to the page as it works.

1. **Search:** Gemini with Google Search finds the provider's official OAuth docs.
2. **Read:** my server downloads each page itself and turns it into text. Pages that need JavaScript go through Gemini's URL reader. Composio's toolkit page is read too.
3. **Review rules:** a second search for app review, verification, partner programs, and forum reports of real wait times.
4. **Write:** Gemini writes the guide from **only those pages**, citing them, with an exact quote behind every documented claim.
5. **Check:** plain code, not AI, looks for each quote in the downloaded page. A quote that isn't there turns the claim into *inferred*; a claim backed only by forums becomes *community*. The agent can never mark anything *tested*.

Finished guides are saved to Neon Postgres. Runs are capped per visitor so a public site can't use up the API key.

---

## ✅ How I checked it

- **🧪 A real end-to-end test on GitHub.** I followed the GitHub guide: registered an OAuth app, created a Composio custom auth config from it, approved the consent screen (it showed my app's name, not Composio's), and ran a real GitHub action through it. It took about 8 minutes against the guide's estimate of 10–30, so I updated the estimate. Seven steps are now marked *tested*. Write-up: [docs/verification/github-2026-12-06.md](docs/verification/github-2026-12-06.md).
- **🔗 Checked against Composio's API.** The GitHub redirect URI and default scopes in the guide match what Composio's toolkit API returns.
- **📝 Agent quotes matched to their source pages:** Linear 34 of 34, Asana 27 of 29, Spotify 25 of 28, Discord 23 of 24.
- **🩹 Things I fixed along the way:**
  - The agent first rated Spotify difficulty 1 because it treated "other users can connect" as optional. For an agent product that's the whole point, so I changed its instructions. It now rates Spotify 4: going public needs a business with 250k monthly users.
  - I'd rated the Slack Marketplace use case 3. It's a review, not a verification, so I changed it to 2.
  - The agent sometimes left out the "connect to Composio" step, so the pipeline now always adds it.

---

## ⚖️ Trade-offs and limitations

- **Only GitHub is tested end to end.** Everything else is *documented* or *inferred*, and labelled that way.
- **Most providers don't publish review times.** Estimates like LinkedIn's 1–8 weeks are my best guess, marked *inferred*.
- **The agent can give different answers on different runs**, and nobody reviews its guides before they go live. The page says so.
- **A matching quote proves the quote is real, not that the conclusion is right.**
- **Some sites block automated readers** (Discord's help centre, Reddit). The agent skips them and says so.
- **Running the agent again replaces the old guide.** There's no version history.
- **No accounts.** The rate limit is per server, and "Email me when ready" isn't wired up yet.
- **Five hand-written guides, not a hundred.** I went deep on five that cover every difficulty level, and let the agent cover the rest.

---

## 💻 Run it locally

```bash
cd web
npm install
cp .env.example .env.local   # then fill in the values
npm run db:migrate           # creates the Neon table
npm run dev                  # http://localhost:3000
```

Needs Node 18.18+. More detail (layout, schema, agent internals): [web/README.md](web/README.md). Design research: [DESIGN_NOTES.md](DESIGN_NOTES.md).

**Stack:** Next.js 15 · React 19 · Tailwind · Vercel AI SDK + Gemini (with Google Search) · Neon Postgres · react-pdf.
