# Genomap: information architecture

The owner's feedback was that the app felt "too loaded, cramped, full". This document has three parts. It audits what each screen asked of people, sets the target structure, and gives each screen a budget that new work has to respect. The rule behind all of it is one job per screen and one primary action per screen. Everything else is one tap away, in a sheet, a sub-page or a step.

Heuristics used:
- **Hick's law:** fewer choices make a faster decision.
- **Miller:** keep about 7 or fewer chunks per view.
- **Progressive disclosure.**
- **Nielsen #8:** aesthetic and minimalist design.

The Landing page is out of scope. The owner loves it, so it is not touched.

## 1. Cognitive-load audit

**How the counts were measured.** A Playwright script (`count.cjs`) counts what sits inside `<main>`. It ignores the nav, tab bar and footer. The demo seed is used, the theme is light, and the browser is Chromium.

**Column key:**

| Column | What it counts |
|---|---|
| ctrls | Interactive controls on the page (links, buttons and inputs). |
| fold | How many of those controls are visible without scrolling. |
| boxes | Bordered or shadowed surfaces of 6000 px² or more. |
| sizes | Distinct font sizes. |
| h | Headings (h1 to h3). |
| height | Full page height in px. |

### Before (commit 3ad8e9d)

**1440 px:**

| Screen | ctrls | fold | boxes | sizes | h | height |
|---|---|---|---|---|---|---|
| Public profile `/v/:name` | 20 | 11 | 17 | 10 | 10 | 1723 |
| Builder home | 7 | 5 | 9 | 9 | 7 | 1337 |
| Builder trail | 18 | 14 | 14 | 7 | 9 | 1456 |
| Builder perks | 7 | 5 | 10 | 8 | 6 | 1777 |
| Builder settings (one long page) | 9 | 5 | 8 | 8 | 6 | 1830 |
| Wallet ceremony | 5 | 3 | 11 | 10 | 6 | 1579 |
| Organizer check-in | 11 | 11 | 5 | 9 | 2 | 1025 |
| Organizer events | 11 | 10 | 11 | 9 | 3 | 1163 |
| Organizer perks (list + editor + claims inline) | 17 | 9 | 10 | 9 | 6 | 1556 |
| Organizer settings | 12 | 5 | 10 | 9 | 5 | 1703 |
| Moderator requests (every request expanded) | 7 | 5 | 6 | 7 | 3 | 1216 |
| Moderator perks | 5 | 3 | 7 | 8 | 7 | 1391 |
| Recruiter home | 8 | 7 | 8 | 9 | 5 | 1180 |
| Recruiter settings | 13 | 5 | 9 | 9 | 6 | 1872 |

**390 px:** heights were 2000 to 3000 px. Examples: profile 3074, builder trail 2647, org perks 2850, builder perks 2516. On several screens nothing actionable sat above the fold: the ceremony had 0 controls above the fold and recruiter home had 0.

**What made it feel heavy:**
- A stat-box row on every home screen: three to four bordered boxes, each with its own label, number and hint.
- Every pass showed all of its fields at once: kind, state, title, organizer, date, proof hash and tx link. Twelve passes made a wall.
- Stamped, offset-shadow buttons were used for every action, so nothing stood out as primary.
- Settings stacked profile, privacy, wallet, agent setup (with client tabs and snippets) and the organizer request on one page.
- Organizer perks showed the list, the full rule editor and the claim tables at the same time.
- The moderator saw every request fully expanded, each with its own Approve button.
- The public profile had a hero, stat boxes, a mini trail, a verify banner, the full verify table and the passport. That made 10 headings.
- Too many type sizes (9 to 10), plus role badges, chips and pills on the same line.

### After (measured on the working tree, demo seed, Chromium)

The `sizes` column skips text that is visually hidden (`.gm-sr`, `aria-hidden`, 0 px). An earlier run counted it, which explains why some older numbers were one higher.

| Screen (route) | ctrls 1440 | fold 1440 | boxes | sizes | h | height 1440 | height 390 |
|---|---|---|---|---|---|---|---|
| Profile `/v/:name` | 16 | 12 | 2 | 6 | 2 | 1411 | 1680 |
| Builder home `/app` | 3 | 3 | 1 | 7 | 3 | 900 | 941 |
| Builder trail `/app/trail` | 14 | 14 | 0 | 5 | 1 | 971 | 1325 |
| Builder perks `/app/perks` | 8 | 8 | 2 | 4 | 1 | 900 | 1036 |
| Builder code `/app/code` | 1 | 1 | 2 | 5 | 1 | 929 | 1035 |
| Account hub `/app/account` | 4 | 4 | 1 | 4 | 1 | 900 | 884 |
| Account › profile | 4 | 4 | 2 | 5 | 2 | 900 | 1024 |
| Account › agents | 2 | 2 | 1 | 5 | 2 | 900 | 970 |
| Setup step 1 `/app/setup` | 3 | 3 | 1 | 6 | 2 | 900 | 1021 |
| Setup step 2 (ceremony) | 4 | 4 | 1 | 7 | 2 | 1029 | 1213 |
| Organizer check-in `/app` | 10 | 10 | 2 | 6 | 2 | 900 | 1202 |
| Organizer events | 6 | 6 | 1 | 3 | 1 | 900 | 948 |
| Organizer perks | 5 | 5 | 1 | 3 | 1 | 900 | 844 |
| Organizer new perk (step 1) | 5 | 5 | 1 | 6 | 2 | 949 | 1065 |
| Moderator requests | 3 | 3 | 1 | 4 | 1 | 900 | 844 |
| Moderator perks | 5 | 5 | 1 | 3 | 1 | 900 | 862 |
| Recruiter home | 4 | 4 | 3 | 6 | 2 | 900 | 928 |
| Recruiter agents | 6 | 6 | 1 | 5 | 2 | 902 | 1041 |

**What closed the last three gaps:**
- **Profile, 10 → 6 sizes.** The section title now uses `--fs-md`, like app blocks. The "Don't take our word for it" text moved to `--fs-base`. Chip counts inherit the chip size instead of using 10 px.
- **Ceremony, 8 → 7 sizes.** The statement uses `--fs-lg`, the sheet and spotlight title size. Stepper numbers use `--fs-xs`. The press-and-hold logic is untouched.
- **Check-in at 390, 1255 → 1202 px with one signed mark.** "Change event" sits next to the date. The card padding is tighter on phones. "Just signed" shows at most 3 rows on phones, so the page no longer grows past that.

On the trail and the profile, the controls are the mark rows themselves. Each row is one button that opens a sheet.

## 2. Target site map

**Public (no session):** `/` (Landing, unchanged) · `/signin` · `/join` · `/validate` · `/v/:username` · `/developers` · `/glossary` · `/oauth/authorize`

### Builder (learner)

Tabs: **Home · Trail · Code · Perks · Account**

| Route | Job | Secondary actions live in |
|---|---|---|
| `/app` | The next step (a spotlight), a one-line facts row, the latest mark | Mark sheet |
| `/app/setup` | 3-step setup: username, anchor wallet, first mark | One step per view (Stepper) |
| `/app/trail` | The passport (mark rows on the helix) | Mark sheet, Share dialog, "Check on Stellar" drawer |
| `/app/code` | The check-in code and QR, nothing else | none |
| `/app/perks` | Perk list with filter (all / unlocked / claimed) | Perk sheet (requirements, claim) |
| `/app/account` | Hub of rows | Sub-pages below |
| `/app/account/profile` | Public switch and link | none |
| `/app/account/wallet` | Linked wallet, or a link to setup | none |
| `/app/account/agents` | Opt-in, pick an AI app, then a guide | Guide sheet (3 steps), "Personal key" disclosure, confirm dialog |
| `/app/account/organizer` | Request organizer access, or its progress stepper | none |

**Recruiter** (a learner with `profile.recruiter`): Home shows a search spotlight and agent and trail rows. Everything else is the builder map.

### Organizer

Tabs: **Check-in · Events · Perks · Trail · Account**

| Route | Job | Secondary |
|---|---|---|
| `/app` | Give a mark: scan or type, then kind, then **Sign** | Event picker sheet ("Change event" sits next to the date), "Just signed": last 5 on desktop, last 3 on phones, with "See all" → event page |
| `/app/events` | List of events | New-event dialog (`?new=1`) |
| `/app/events/:id` | One event: tally, "Anchor all", signed rows | none |
| `/app/perks` | Your perks list | Perk sheet (rules, claims, archive with confirm) |
| `/app/perks/new` | 3-step composer: what it is, who can unlock it, spots and review | Stepper |
| `/app/perks/available` | Perks the organizer can claim with their own trail | Perk sheet |
| `/app/trail`, `/app/account/*` | As for the builder; the organizer's own code is reached from Trail ("My code") | |

### Moderator

Tabs: **Requests · Perks · Account**

| Route | Job | Secondary |
|---|---|---|
| `/app` | Queue of requests, oldest first, with a "Start reviewing" button | Review sheet: facts, note, an "I verified outside the app" checkbox, then Approve. After Approve it moves to the next request. |
| `/app/perks` | All perks (read and archive) | Perk sheet |
| `/app/account` | Hub (no wallet row) | |

**Legacy redirects:** `/app/settings` → `/app/account`; `/app/settings#agent` → `/app/account/agents`.

## 3. Key flows

1. **First run (builder):** `/app` shows the spotlight "Finish setup" → `/app/setup`.
   - Step 1, username: claim it.
   - Step 2, wallet ceremony: Freighter, or "Use another wallet" (WalletConnect) as a disclosure.
   - Step 3, first mark: show your code.
   - Then back to Home.
2. **Get a mark:** Code tab → the organizer scans it → the mark appears on Home as "Latest mark". Tapping it opens the mark sheet, which shows the state, an explanation and "What's this?".
3. **Share and prove:** Trail → Share dialog (privacy switch, copy link) → or the "Check on Stellar" drawer (verdict first, table below).
4. **Perk:** Home spotlight "You unlocked a perk" → `/app/perks?open=id` → sheet → Claim (the button sits in the footer) → toast.
5. **Organizer check-in:** `/app` with the event chosen → scan or type → kind → Sign → "Just signed" updates. The event is changed in the picker sheet. Anchoring happens per row or with "Anchor all".
6. **Organizer perk:** Perks → "Offer a perk" → 3 steps → Publish → list and toast.
7. **Moderator:** "Start reviewing" → sheet → tick the checkbox → Approve → the next request opens automatically. A toast confirms each approval.
8. **Recruiter agent:** Account → Agents → opt in → pick a client → a 3-step guide sheet (Back / Next / Done). The key is created inside the guide when that client needs one.

## 4. Per-screen budgets (the contract for new work)

**Global rules:**
- One primary (blaze, stamped) button per view.
- Other actions use `gm-btn--soft`.
- Type sizes per screen: 7 or fewer.
- Headings: 3 or fewer per view. Sheets may add 2.
- Bordered surfaces: 3 or fewer per view. List groups count as one.
- Nothing technical (hash, tx, contract) is shown by default. It lives in a sheet or a disclosure.
- **Black budget (balance pass):** no ink slabs for content. Code goes in one light console with tabs; at most one dark focal object per screen (the check-in code). See `DESIGN.md` §3 "How much black".
- **Public pages follow the same rhythm:** one message + one primary action at the top, technical content behind tabs further down, numbered steps instead of a paragraph, definitions as rows instead of cards.

| Screen | Primary action | Max controls above fold (1440 / 390) | Max height at 390 |
|---|---|---|---|
| Builder home | Spotlight CTA | 5 / 4 | 1100 |
| Trail | (none; rows open sheets) | rows + 2 header actions | grows with marks |
| Code | Copy | 2 / 2 | 1100 |
| Perks (builder) | (rows) | filter + rows | grows with perks |
| Account hub | (rows) | 5 / 5 | 950 |
| Account sub-pages | one form or one switch | 4 / 4 | 1100 |
| Setup step | the step's CTA | 4 / 3 | 1250 |
| Organizer check-in | Sign mark | 10 / 9 | 1250 (3 signed rows max on phones) |
| Events | New event | rows + 1 | grows |
| Event detail | Open check-in | 4 + rows | grows |
| Organizer perks | Offer a perk | rows + 2 | grows |
| Perk composer step | Next / Publish | 5 / 5 | 1100 |
| Moderator queue | Start reviewing | rows + 1 | grows |
| Review sheet | Approve (disabled until the box is ticked) | 4 | sheet scrolls |
| Public profile | Check against Stellar | 3 hero controls (copy wallet, share, check) + chips + rows | grows with marks |

**Empty states** (each one has one way forward and no duplicate primary):

| Screen | When it is empty | What it shows |
|---|---|---|
| Organizer check-in | No events | "Create your first event" with **Create an event** |
| Events | No events | Header **New event** only; the empty body explains why events matter |
| Organizer perks | No perks | The header action is hidden; the empty body holds **Offer a perk** |
| Moderator queue | Nothing waiting | Title "No requests waiting." plus "All caught up" |
| Trail | No marks | "Nothing here yet." with **Show my check-in code** |
| Builder perks | Nothing unlocked | Locked rows, each with "0 of N requirements met"; the filter appears only once something is unlocked or claimed |

All of these budgets are met as of the last measurement (§1 "After"). Status and history are in `design/HANDOFF.md`.

### Balance pass (public pages)

| Screen | Before | After |
|---|---|---|
| `/developers` (For recruiters and agents) | Title, lead, 3 heavy on-chain nodes, a boxed steps card and 2 CTAs on the left; 3 black code blocks (curl, JSON, MCP) on the right. About 25 % of the light page was near-black. | Hero (message + 1 primary + 1 soft) beside the flow emblem; "Try it" with one light console (Request · Response · MCP); "Get started" as 3 numbered steps. Near-black pixels: 25 % → under 2 %. |
| `/glossary` | 15 bordered cards with 15 blaze dots | One reading list with dashed rules, dusk dots, definitions in `--text-2` |
| `/oauth/authorize`, 404 | Black agent tile; two stamped buttons side by side | Agent tile in dusk; the secondary action is soft |
| `/signin`, `/join` (dark) | The illustration panel was a deep `--surface-2` well, half the page | It sits on the page with a hairline |
| "Check on Stellar" table | A filled ink disc per cell (14 on a 7-mark trail) | Soft tick with a solid edge |

## 5. Patterns that implement this (`web/src/kit.jsx`, `web/src/styles/flow.css`)

| Pattern | What it does and how it behaves |
|---|---|
| **Sheet** | One component with three shapes: a bottom sheet on phones, a right drawer at 48rem and wider (`kind="drawer"`), and a centered dialog (`kind="dialog"`). It is portal-rendered and sets `#root` to `inert`. It traps focus with Tab, closes on Escape (only the topmost sheet in a stack), locks scroll and returns focus to the trigger. It autofocuses `[data-autofocus]`. |
| **useConfirm** | Replaces `window.confirm`. It is a stacked dialog; for a danger confirm, focus starts on Cancel. |
| **Stepper** | Knots on a strand: done, current and to-do, plus a screen-reader state. |
| **Disclosure** | A "Show more" toggle with a rotating chevron. |
| **Help** | "What's this?" in plain words from `glossary.terms`, in the dusk tint. A compact "?" variant exists for tight labels. |
| **ListGroup / ListRow** | Rows that lead somewhere. |
| **SectionCard** | One quiet surface per job. |
| **BackLink** | Link back to the parent page. |
| **Facts** | A line of numbers instead of stat boxes. |
| **ToastProvider / useToast** | Toasts sit above the tab bar on phones. While a sheet is open on a phone, they move to the top so they never cover the sheet. |
| **EmptyState** | `Empty` in `ui.jsx`. |
| **PageHeader** | Calmer: the kicker is mono micro text. |
| **MarkRow / StateGlyph / MarkSheet** | In `marks.jsx`. The full pass appears only inside the sheet. |
