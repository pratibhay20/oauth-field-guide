# Design notes: Composio's visual language

Research for the OAuth-setup guide site. All values below were **measured with `getComputedStyle` / the sites' own CSS custom properties** on 2026-12-06 unless marked `(inferred)`.

Pages studied:
- composio.dev (homepage)
- composio.dev/toolkits (listing: sidebar categories + card grid)
- composio.dev/toolkits/gmail (toolkit detail)
- docs.composio.dev (landing) and docs.composio.dev/toolkits/managed-auth (long-form docs), light + dark
- composio.dev/pricing (plan cards, comparison table)

Useful fact for the product: the managed-auth directory currently lists **139 toolkits with Composio-managed OAuth vs 548 "bring your own OAuth app"**. That 548 is the audience for our guides.

---

## 1. The feel

Composio looks like an **engineering tool printed on graph paper**: off-white `#f6f6f6` page, pure-white cards, hairline 1px borders at 6–10% black, and **square corners almost everywhere** (buttons, inputs, tabs, toolkit cards, docs callouts and tables are all `border-radius: 0`). Two typefaces do all the work: a calm, slightly condensed grotesk at **weight 400** with tight negative tracking for headlines (no bold display type), and **JetBrains Mono in UPPERCASE** for every button, nav item, eyebrow label, badge, breadcrumb and count. Color is nearly absent: near-black ink, greys made from black-at-alpha, and one **electric ultramarine `#0007cd`** used sparingly as an ink highlight (a solid blue block behind a headline phrase, or a phrase colored blue). Page sections sit inside a 1240px column framed by **visible 1px vertical rails** (`border-x`), so the layout reads like a technical blueprint rather than floating marketing cards.

---

## 2. Design tokens

Measured from `composio.dev` `:root` / `.dark` and `docs.composio.dev` `:root` / `.dark`. Hex approximations of oklch values are marked `~`.

```css
:root {
  /* ── Surfaces ── */
  --bg:            #f6f6f6;               /* marketing body bg (measured) */
  --bg-docs:       #fbfbfb;               /* docs body bg (measured) */
  --surface:       #ffffff;               /* cards, panels, nav bar */
  --surface-sunk:  rgba(15,15,15,0.025);  /* "well" panels on homepage (measured, foreground/2.5%) */
  --surface-muted: #f3f3f3;               /* docs inline code bg, table header bg (measured) */
  --hero-dark:     #0f0f0f;               /* dark hero band at top of homepage (measured) */

  /* ── Ink (always near-black with alpha, not grey hexes) ── */
  --ink:           #0f0f0f;               /* primary text (measured) */
  --ink-body:      rgba(15,15,15,0.90);   /* docs paragraph text (measured) */
  --ink-2:         rgba(15,15,15,0.70);   /* secondary: sidebar items, sub-headings (measured) */
  --ink-3:         rgba(15,15,15,0.55);   /* card descriptions, "SHOWING 1–30" (measured) */
  --ink-4:         rgba(15,15,15,0.45);   /* eyebrow labels, inactive tabs (measured) */
  --ink-5:         rgba(15,15,15,0.35);   /* counts next to categories (measured) */
  --ink-docs-muted:#585858;               /* docs muted fg (measured) */

  /* ── Lines ── */
  --line:          rgba(0,0,0,0.06);      /* toolkit/tool card border (measured) */
  --line-2:        rgba(0,0,0,0.08);      /* inputs, info card (measured) */
  --line-3:        rgba(15,15,15,0.10);   /* section rails, panels (measured) */
  --line-hover:    rgba(0,0,0,0.12);      /* card border on hover (measured) */
  --line-strong:   rgba(0,0,0,0.15);      /* secondary button border (measured) */
  --line-solid:    #e5e5e5;               /* docs tables/inputs, oklch(92.2% 0 0) (measured) */

  /* ── Brand ── */
  --brand:         #0007cd;               /* "brand-readable" on light: links, highlighted words, highlight block (measured) */
  --brand-soft:    #51a2ff;               /* light-blue accent: eyebrow labels, NEW/COMING SOON tags, active category (measured) */
  --brand-hover:   #3590f5;               /* (measured) */
  --brand-tint:    rgba(0,7,205,0.05);    /* "Ask AI" button bg (measured, approx of oklab value) */
  --brand-tint-line: rgba(0,7,205,0.20);  /* "Ask AI" button border (measured, approx) */
  --highlight:     #d4ff4a;               /* acid-lime highlight token exists; used rarely (measured) */

  /* ── Status (measured oklch; hex ~) ── */
  --success:       oklch(54.6% .16 155.8);   /* ~#00995a */
  --warning:       oklch(66.6% .16 75);      /* ~#c98a00 */
  --danger:        oklch(57.7% .215 27.3);   /* ~#e7000b */
  /* tinted-badge recipe measured from the OAUTH2 badge: */
  --success-bg:    oklch(98.2% .018 155.8);  /* ~#f0fdf4 */
  --success-fg:    oklch(52.7% .154 150.1);  /* ~#008236 */
  --success-line:  color-mix(in oklch, oklch(62.7% .194 149.2) 30%, transparent);
  --docs-tab-green: #00c950;                  /* ~ active-tab underline + dot on managed-auth page */

  /* ── Type ── */
  --font-sans: "Geist", ui-sans-serif, system-ui, sans-serif;   /* site uses geistSans */
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  /* ── Shape ── */
  --radius-0:  0px;      /* default for buttons, inputs, tabs, list cards, tables, callouts */
  --radius-sm: 4px;      /* inline code, tiny tags (measured) */
  --radius-md: 8px;      /* nested UI mock cards (measured) */
  --radius-lg: 10px;     /* larger showcase panels (measured) */
  --radius-xl: 18px;     /* floating "info card" on toolkit detail (measured) */
  --radius-pill: 9999px; /* suggestion chips only */

  /* ── Elevation ── */
  --shadow-none: none;                                    /* default */
  --shadow-sm:   0 1px 2px rgba(0,0,0,0.05);             /* card hover (inferred: Tailwind shadow-sm) */
  --shadow-float: 0 24px 60px -22px rgba(0,0,0,0.12),
                  0 6px 18px -10px rgba(0,0,0,0.06);     /* floating info card (measured) */

  /* ── Layout ── */
  --page-max: 1240px;    /* max-w-page (measured) */
  --gutter:   40px;      /* section horizontal padding desktop (measured), 20px mobile */
  --section-y: 64px;     /* section vertical padding (measured) */
  --grid-gap: 12px;      /* toolkit card grid gap (measured) */
  --docs-measure: 960px; /* docs article width (measured) */
}

/* Dark (measured from composio.dev .dark + docs .dark) */
:root[data-theme="dark"], .dark {
  --bg:           #0f0f0f;
  --bg-docs:      #0f0f0f;
  --surface:      #1e1e1e;   /* card */
  --panel:        #151515;
  --surface-muted:#1f1f1f;
  --ink:          #ffffff;
  --ink-body:     rgba(255,255,255,0.90);  /* (inferred, mirrors light) */
  --ink-2:        rgba(255,255,255,0.70);  /* (inferred) */
  --ink-3:        rgba(255,255,255,0.60);  /* measured on hero secondary button */
  --ink-4:        rgba(255,255,255,0.40);  /* measured on "TRUSTED BY" */
  --ink-docs-muted:#b4b4b4;
  --line:         rgba(255,255,255,0.06);  /* docs border #ffffff0f */
  --line-2:       rgba(255,255,255,0.08);
  --line-3:       rgba(255,255,255,0.10);
  --line-strong:  rgba(255,255,255,0.30);  /* measured: LOG IN / GET A DEMO border on dark hero */
  --line-solid:   #2c2c2c;
  --brand:        #51a2ff;   /* in dark, the light blue becomes the readable ink */
  --brand-soft:   #51a2ff;
  --brand-block:  #0007cd;   /* the solid highlight block stays ultramarine */
  --highlight:    #c9f53a;
  --success:      oklch(64.8% .17 155.8);
  --warning:      oklch(75.8% .163 75);
  --danger:       oklch(63.7% .208 25.3);
}
```

### Type scale (measured)

| Role | Font | Size / line-height | Weight | Tracking | Notes |
|---|---|---|---|---|---|
| Display (homepage hero) | Geist | 64 / 69px | 400 | −1.6px (−0.025em) | white on `#0f0f0f` |
| H1 (page) / H2 (section) | Geist | 44 / 48.4px | 400 | −1.1px (−0.025em) | weight 400, never bold |
| Pricing H1 | Geist | 48 / 52.8px | 400 | normal | |
| Docs H1 | Diatype→Geist | 30 / 36px | 500 | −0.3px | |
| Docs H2 | Diatype→Geist | 24 / 32px | 500 | −0.24px | margin 48px top / 24px bottom |
| Big number (price) | Geist | 48 / 48px | 400 | −1.2px | |
| Lead paragraph | Geist | 18 / 27px | 400 | −0.2px | `--ink` at 65% |
| Lead (toolkit detail) | Geist | 16 / 26px | 400 | normal | 65% ink |
| Body (docs) | Diatype→Geist | 16 / 28px | 400 | normal | 90% ink, paragraphs mb 20px |
| Card title | Geist | 16 / 17.6px | 500 | normal | |
| Card description | Geist | 14 / 16.8px | 400 | normal | 55% ink, 2-line clamp |
| Sidebar item | Geist | 14 / 15.4px | 400 | normal | 70% ink; active = `#51a2ff` |
| Button / nav | JetBrains Mono | 14 / 21px | 400 | −0.154px | UPPERCASE |
| Eyebrow / label | JetBrains Mono | 11 / 13.2px (12/16 on hero) | 400 | +0.55px (0.05em) | UPPERCASE, 40–45% ink |
| Tab | JetBrains Mono | 11 / 16.5px | 400 | +0.55px | UPPERCASE |
| Badge | JetBrains Mono | 10 / 15px | 400 | +0.5px | UPPERCASE |
| Count | JetBrains Mono | 10 / 12px | 400 | normal | 35% ink |
| Inline code | JetBrains Mono | 14px | 400 | | bg `#f3f3f3`, 1px `#e5e5e5`, radius 4, pad 2px 6px |
| Code block | JetBrains Mono | 13 / 18.6px | 400 | | |

---

## 3. Component patterns

**Top nav.** 53px tall, white, 1px bottom border `--line-solid`, fixed. Logo left; nav items as mono uppercase 14px text buttons (`PRODUCTS ⌄`), padding 0 8px; on the right a 32px square search icon button, a ghost `LOG IN` (1px border) and a solid black `GET STARTED – FREE`. Nav CTAs are compact: padding 6px 8px.

**Primary button.** `background:#000; color:#fff;` JetBrains Mono 14px UPPERCASE, height 44px, padding 0 20px (12px 24px on hero), **radius 0**, no shadow. Often ends with a text arrow `→`. On dark: inverted (white bg, black text).

**Secondary button.** White bg, 1px `rgba(0,0,0,.15)` border, black mono uppercase text, same 44px height, radius 0. On dark: transparent bg, 1px `rgba(255,255,255,.3)` border, text at 60% white.

**Eyebrow label.** A **6×6px solid square** in `#51a2ff` + mono 14px label in `#51a2ff` (`■ TOOLS & TRIGGERS`), or plain mono 11px uppercase at 40–45% ink, tracking +0.55px (`CATEGORIES`, `SHOWING 1–30 OF 2159`, `TRUSTED BY`).

**Headline highlight.** One phrase per headline gets brand treatment: either a **solid `#0007cd` block** behind white text (padding 0 0.2em, no radius), as in "in minutes" on dark, or simply **colored `#0007cd`** text ("stops halfway", "your whole team") on light. Never a gradient.

**List card (toolkit card).** The workhorse.
- `background:#fff; border:1px solid rgba(0,0,0,.06); padding:20px; radius:0; gap:16px` (flex column)
- 36×36 logo (no frame), name 16px/500, description 14px at 55% ink, clamped to 2 lines
- Hover: `transform: translateY(-2px); border-color: rgba(0,0,0,.12); box-shadow: shadow-sm; transition: all 200ms`
- Optional mono tag top-right (`+ INSTANT`, `NEW`) in `#51a2ff`

**Card grid.** CSS grid, fixed 220px columns (3 across beside the sidebar), **gap 12px**, so the cards read as tiles separated by thin gutters.

**Sidebar filter (toolkits page).** 220px wide. Mono 11px uppercase heading `CATEGORIES` at 45% ink. Items are 14px sans at 70% ink, padding 6px 0, with the count right-aligned in mono 10px at 35% ink. Active item is `#51a2ff` text (no pill, no background).

**Tabs (toolkit detail).** Segmented, square. Active tab is solid black with white mono 11px uppercase text and a count (`TOOLS 61`). Inactive is white with 45% ink. Padding 10px 16px.

**Tabs (docs).** Underline style: 14px/500 sans, padding 8px 12px; active has a 2px bottom border plus an 8px colored dot before the label (green for "managed"); inactive is `#585858` with a transparent border. Counts follow the label.

**Search input.** Height 40px, white bg (docs: `#fbfbfb`), 1px `rgba(0,0,0,.08)` (docs `#e5e5e5`), **radius 0**, padding 0 12px with a 16px magnifier icon and gap 10px, placeholder 14px at ~45% ink. Docs version is full-width with 40px left padding for the icon.

**Badge (status tag).** Mono 10px UPPERCASE, tracking +0.5px, padding 4px 10px, radius 0, a **tinted bg + 30% border + saturated text** of one hue (OAUTH2 = green-50 bg / green-700 text / green-500@30% border). Outline variant: transparent bg, 1px border and text in `#51a2ff`, radius 4, padding 2px 4px, mono 12px/500 (`COMING SOON`).

**Floating info card (toolkit detail hero).** The only soft element: white, 1px `rgba(0,0,0,.08)`, **radius 18px**, big soft shadow (`--shadow-float`). Header row: logo, name, badge on the right. Body: description, then a meta row of mono 11px uppercase stats with tiny icons (`61 TOOLS · 2 TRIGGERS`, `MANAGED AUTH`).

**Breadcrumb.** Mono 11px uppercase at 60% ink, tracking +0.55px, separated by ` / ` (`HOME / ALL TOOLKITS / GMAIL`).

**Docs callout.** Full-width, 1px border (`#e5e5e5` at 40%), bg `#f3f3f3` at 35%, **radius 0**, padding 8px 12px, text 13px/21px `#585858`, links in `#0007cd`. Quiet: no icon, no colored left bar.

**Links in prose.** `#0007cd`, weight 500 in docs lists, **no underline** by default.

**Tables.** White, 1px `#e5e5e5` outer border, radius 0. Header row bg `#f3f3f3`, 14px/600; cells padding 10px, 14px text. The pricing comparison uses 16px cells with padding 14px 16px and hairline row separators (inset `0 -1px 0 #e5e5e5`).

**Code / terminal block.** Dark `#1e1e1e` panel, 1px `rgba(255,255,255,.08)`, radius 8, mono 12–13px; a `$` prompt for shell commands.

**Suggestion chips.** The only pill shape: white, 1px `rgba(0,0,0,.1)`, 13px sans at 60% ink, padding 6px 14px. Used under the "Try Gmail now" prompt box.

**Section frame.** Each section is a 1240px column with `border-left/right/top: 1px solid rgba(15,15,15,.1)` and padding 64px 40px. Stacked, they form continuous vertical rails down the page. The homepage hero is a full-bleed `#0f0f0f` band; everything after it is light.

**Copy tone.** Short, plain, imperative, developer-literal. Headlines are sentence case with one highlighted phrase: "Plug every app into your agents", "Don't settle for AI that stops halfway", "Start for free. Upgrade when your team grows." Sub-copy is factual ("Every Gmail action and event your agent gets out of the box."). CTAs are uppercase mono verbs: `GET STARTED FOR FREE`, `GET A DEMO`, `TRY IT IN YOUR AI →`, `SEE IT WORK`, `COPY PROMPT`. Docs prose is direct second person ("You do not need to register an OAuth app…"), states trade-offs plainly, and defines terms in bold.

---

## 4. Do / Don't for our site

**Do**
- Use `#f6f6f6` page / `#fff` cards / hairline black-alpha borders as the whole palette; let color mean something (difficulty tiers, confidence labels, brand highlight).
- Keep **radius 0** on buttons, inputs, tabs, list cards, tables and callouts. Reserve 18px for at most one floating summary card per page.
- Use **JetBrains Mono UPPERCASE** for every button, tab, label, badge, breadcrumb, count, step number and time value. Use Geist 400 with negative tracking for headlines.
- Highlight one phrase per headline in `#0007cd` (text color, or a solid block on dark).
- Use the 6px square bullet + mono label as the section eyebrow.
- Show data densely: counts, slugs, monospace IDs (e.g. tool slugs `GMAIL_SEND_EMAIL`, scope strings), like Composio does.
- Use the framed 1240px column with visible 1px rails for page structure.
- Write copy the way Composio does: short, literal, second person, trade-offs stated plainly.
- Support dark mode with the measured `.dark` tokens.

**Don't (anti-slop rules)**
- No purple/indigo gradients, no gradient text, no glassmorphism, no glowing blobs. (Composio does use a faint blurred-blue backdrop behind some heroes; skip it, since it's the part most likely to read as generic.)
- No emoji in UI chrome, card titles or headings. Use simple 1.5px-stroke line icons (Lucide-style) at 14–16px, or none.
- No rounded-2xl cards with drop shadows everywhere. Cards are flat until hovered.
- No bold 700 display headlines and no centered text walls. Center only short hero headlines; left-align everything that is read.
- No "✨ AI-powered", "Supercharge", "Unlock", "Seamlessly" copy. No 3-column feature grid of icon + title + vague sentence.
- No colored left-border callouts with icons (the generic docs look). Use Composio's quiet bordered box, and a tinted tag inside it when severity matters.
- Don't use the Composio logo, wordmark, or claim to be official. Our wordmark is plain text in mono (e.g. `OAUTH FIELD GUIDE`) with a footer line saying it's an independent take-home built on Composio's public docs.

---

## 5. Mapping to our three screens

### Shared chrome
- **Top bar:** 53px white, 1px bottom border. Left: our text wordmark in mono uppercase. Nav items (mono 14px): `LIBRARY`, `REQUEST A GUIDE`, `METHOD` (how guides are made and how confidence is labelled). Right: solid black `GENERATE A GUIDE →`.
- **Difficulty tier system** (consistent everywhere), built with the tinted-badge recipe:
  - `TIER 1 · INSTANT`: green (success tokens)
  - `TIER 2 · REVIEW TO PUBLISH`: blue (`#51a2ff` line/text, brand tint bg)
  - `TIER 3 · VERIFICATION / AUDIT`: amber (warning tokens)
  - `TIER 4 · GATED ACCESS`: red (danger tokens)
  
  Pair the tier badge with a **4-segment meter** (four 6×6 or 16×4 squares, filled up to the tier) so it reads without color.
- **Confidence labels** (outline badges, mono 10px): `TESTED` (solid green tint: an agent actually did it), `DOCUMENTED` (blue outline, with a source link), `INFERRED` (grey dashed 1px border, 45% ink). Never use emoji for these.
- **Owner tags on steps:** `AGENT` (black bg, white mono) vs `YOU` (white bg, 1px black border, black mono). These echo the black/white segmented tabs.

### (a) Guide library
- Hero inside the framed column: eyebrow `■ OAUTH APP SETUP GUIDES`; H1 at 44px/400, e.g. "Know what it takes to ship OAuth **before you start**" with the last phrase in `#0007cd`; a 16px lead at 65% ink; a big 40px square search input ("Search 100 apps or paste a URL") with the primary button beside it.
- Below: the **toolkits-page layout**. Left: a 220px sidebar with mono `DIFFICULTY` heading, tier items with counts, then `CATEGORY`, then `COMPOSIO AUTH` (Managed available / Bring your own). Right: `SHOWING 1–12 OF 100` mono label, sort control, and a 3-column grid of 220px square-cornered cards (12px gap).
- **Card content:** 36px logo, app name 16/500, tier badge top-right, then a 2-line description slot used for the one-line verdict ("Self-serve. Live in ~20 min. Public apps need Slack review."). Footer row in mono 11px at 45% ink: `ACTIVE ~30M · WAIT 0–2D` and a confidence dot. Hover per the card spec.
- **Empty search result** becomes a CTA card in the grid: dashed 1px border, "No guide for 'Zoho' yet", `GENERATE IT NOW →`.

### (b) Guide detail
- Breadcrumb `LIBRARY / SLACK`. Two-column hero: left has H1 "Slack OAuth app setup", a 16px/26 lead and the buttons `COPY SHARE LINK` (primary) and `EXPORT MARKDOWN` (secondary). Right has a **floating summary card** (the one 18px-radius element): logo, name, tier badge; then a **time split** as two big numbers, `ACTIVE EFFORT 45 MIN` and `APPROVAL WAIT 1–3 WEEKS`, each 32px Geist with a mono label; then a meta row (`7 STEPS · 3 AGENT · 4 YOU`, `COMPOSIO MANAGED: YES`, `LAST VERIFIED 2026-12-06`).
- **Body (docs-style, 960px measure, 16/28 text):**
  - Sticky left rail (220px) with an on-page TOC in 14px sans, active item in `#51a2ff`.
  - `■ AT A GLANCE`: a short verdict paragraph plus a Composio-style quiet callout: "Composio already manages an OAuth app for Slack. You only need this guide if you want your own name on the consent screen, custom scopes or separate rate limits."
  - `■ STEPS`: a numbered list where each step is a flat bordered row (radius 0). It holds a mono step number `01`, the title (16/500), the owner tag `AGENT`/`YOU`, a time estimate in mono, a body, inline code for scopes and redirect URIs, and a confidence badge with source links. Steps the agent actually ran show a compact "agent log" disclosure using the dark terminal block style.
  - `■ REQUIREMENTS`: a docs-style table (Requirement | Needed when | Confidence | Source).
  - `■ BLOCKERS & HOW TO GET PAST THEM`: bordered rows with a red/amber tinted tag (`COMMON`, `HARD STOP`) and a "What to do" line.
  - `■ WHAT WE TESTED VS WHAT WE DIDN'T`: a two-column table, which is the honesty section.
  - `■ SOURCES`: a list of links in `#0007cd` with mono domain labels.
  - `■ NEXT STEP`: a black terminal block showing where the client ID and secret go in a Composio custom auth config.

### (c) Request a new integration (live generation)
- Framed column, left-aligned. Eyebrow `■ GENERATE A GUIDE`. H1 "Investigate any app, **in real time**". One large square input (48px, mono placeholder `notion.so or "Zoho CRM"`) and a primary `INVESTIGATE →` button. Below it, suggestion chips (the only pills) with example apps.
- **While generating**, use a two-pane layout:
  - Left (380px): a **live agent log** styled like Composio's terminal panel (`#1e1e1e`, mono 12px). Each line has a mono timestamp and a status glyph (`·` pending, `✓` done, `!` uncertain), e.g. "fetching developers.zoho.com/oauth… ✓". Show sources as they're found.
  - Right: the **guide assembling itself** in the exact detail-page layout. Sections not yet written appear as flat grey skeleton rows (`--surface-muted`, no shimmer gradient), filled in as they stream; each section header carries a mono status (`RESEARCHING`, `DRAFTING`, `VERIFYING`, `DONE`).
- **On finish:** a quiet success callout, "Guide ready. Shareable at /guides/zoho-crm", with `COPY LINK` and `OPEN GUIDE`. The confidence summary is shown in mono: `12 DOCUMENTED · 3 INFERRED · 0 TESTED`.

---

## 6. Fonts

| Used by Composio | Where | License | What we use |
|---|---|---|---|
| **Geist** (loaded as `geistSans`) | composio.dev headings + body | Free (SIL OFL, by Vercel). On Google Fonts as "Geist", or npm `geist` | **Geist** (`next/font/google` → `Geist`, or Google Fonts link) |
| **JetBrains Mono** | composio.dev + docs: buttons, labels, code | Free (OFL). On Google Fonts | **JetBrains Mono** |
| **Geist Mono** | small ASCII-art/terminal bits | Free (OFL). On Google Fonts | optional; JetBrains Mono covers it |
| **ABC Diatype** (`abcDiatype`) | docs.composio.dev body + headings | Commercial (Dinamo), not free | Substitute **Geist** (closest free neo-grotesk; keeps one sans family across the site) |
| Roobert TRIAL, Flecha Test S | declared in CSS but not loaded on any page studied | Commercial trial | ignore |

Google Fonts link (if plain HTML):
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

---

## 7. How setup guides are presented (patterns adopted)

Studied: Composio's toolkit doc pages (e.g. docs.composio.dev/toolkits/slack), "Managed vs custom auth" (docs.composio.dev/docs/authentication/custom-app-vs-managed-app), and the managed-auth directory. Composio's own provider setup lives inside FAQ accordions on each toolkit page ("How do I set up custom OAuth credentials for Slack?"), written as short H3 phases ("Create the Slack app") each followed by a decimal ordered list of 14px click-path steps with bold UI labels and a link to the provider console. "Managed vs custom auth" uses: a one-paragraph definition, "What X gives you / What changes with Y" bullet pairs, a "When your own app makes sense" list, then numbered dashboard steps and a code block, and a "Next" card row.

Adopted, and why:

| Pattern | Source | Why |
|---|---|---|
| Phases (H3) containing numbered steps | Composio toolkit FAQ; Stripe/Vercel step guides | Long setups (Gmail has 20 steps) stay scannable; the TOC can list phases. |
| Global step numbering (`01`–`20`) in a mono gutter | Stripe's numbered steps | Steps stay addressable across phases ("stuck on step 14"). |
| Click paths as ordered sub-lists; copyable values in label/value rows with Copy | Composio FAQ steps; Vercel env-var rows | Redirect URIs and scopes are the most copy-pasted strings; one click and no typo. |
| "Before you start" requirements table | Stripe "Before you begin", Vercel "Prerequisites" | Surfaces blockers (verified domain, company page, admin rights) before step 1. |
| Quiet bordered callout with a mono label, no icon | Composio docs callout | Used for the Composio "you may not need this" note, matching their tone. |
| Sticky right-side "On this page" TOC (we put it left, as Composio's docs sidebar is) | docs.composio.dev | Long page, jump to Blockers or Sources. Becomes a horizontal jump bar on mobile. |
| Summary card at top: tier, effort vs wait, can-I-test-first | New (the brief's core questions) | Answers "how hard, how long" before any reading. |
| Footnote-style source refs `[n]` next to every claim, plus a Sources list | Academic/Wikipedia; Stripe changelog links | Makes "what sources support this" checkable line by line. |
| Confidence badge on every claim + legend strip under the hero | New | The brief asks to separate tested / documented / uncertain. |
| "Connect to Composio" closing section with code block | Composio "Create a custom auth config" + "Pass the auth config ID" | The concrete "what to do next" after the provider work. |
| "What we verified, and what we didn't" three-column block | New | Honesty section: tested (empty for now), documented headlines, open questions. |
