# Redesign direction: from MVP to product

> **Round 1** (below) turned the MVP into a product. **Round 2, "less loaded"** (at the end), replaced much of round 1's information architecture after the owner said the app felt too loaded and cramped. Where they disagree, round 2 and `IA.md` win.

The landing page sets the brand: field paper, ink, one blaze voice, topographic texture, stamped buttons and the helix. The signed-in app and the public profile now speak the same language, with the density and calm of a working tool.

## Principles
1. **Proof is the product.** A mark is a collectible *pass*, not a row of text. The public profile is the flagship screen.
2. **One primary job per screen, but never a dead end.** Every view leads with its job and closes with the next step (set username → link wallet → first mark → perks).
3. **Dense but calm.** Small type for metadata (mono "coordinates"), generous type for names, and colour only where it means something: blaze = you / new / action, ink = proof (on-chain solid, verified outlined). *(Superseded by the one-family palette: no pine green; see `DESIGN.md` §3.)*
4. **Same parts everywhere.** Builder view and public view use the same `Pass`, `Passport` and `VerifyReport`. The organizer and moderator use the same `PageHeader`, `Stat`, `Panel` and `Empty`.
5. **Honest UI.** No fake numbers. Every stat is computed from API data, and empty states say what will fill them.

## Navigation model
- **Public pages** keep the marketing top bar (logo, Validate / For recruiters / Glossary, EN/ES, theme, CTA).
- **App shell (`/app/*`)** sits under the same top bar:
  - **≥ 64rem:** a sticky left **sidebar** (15rem) with an identity block (avatar, name, @username, role badge, recruiter flag), icon navigation with counts, a "Public profile" link and Sign out.
  - **< 64rem:** a compact identity strip at the top and a fixed **bottom tab bar** (icons and labels, safe-area aware, at most five items).
- Routes per role (all existing routes kept, new ones added):

| Role | Nav (route) |
|---|---|
| Builder | Home `/app` · Trail `/app/trail` · Perks `/app/perks` · My code `/app/code` · Account `/app/settings` |
| Organizer | Check-in `/app` · Events `/app/events` · Perks `/app/perks` · Trail `/app/trail` · Account `/app/settings` (code at `/app/code`) |
| Moderator | Requests `/app` · Perks `/app/perks` · Account `/app/settings` |
| Recruiter | Builder nav. Home gets a recruiter panel (search plus agent setup shortcut), and Account opens the agent setup first. |

## Information architecture per screen
- **Builder home:** greeting header → *Next steps* progress card (username → wallet → first mark, done states with ticks; hidden once complete) → stat row (marks, wins, on-chain, events) → recent passes (3) with "See full trail" → perks teaser (unlocked count, closest perk) → quick card "Show my check-in code". Recruiters also get a validator search plus an "Connect your AI agent" card.
- **Trail (passport):** identity hero (avatar, name, @username, short wallet + copy, public link + copy / view) → stats → filter chips by kind (with counts) and a Grid/Timeline toggle → passes. "Check against Stellar" sits in the hero, and the report opens under it.
- **Perks (builder):** summary (unlocked / claimed / total) → filter (All / Unlocked / Claimed) → perk cards: organizer, title, description, a requirement checklist with progress bars per rule, spots left, and a state (locked / unlocked / claimed / sold out). Claim reveals the redemption code as a ticket stub with copy.
- **My code:** a ticket-style card with the QR, grouped code, copy, and a "same code at every event" note. A wallet reminder appears if no wallet is linked.
- **Account:** sections in order of importance: Identity (public link), Anchor wallet (permanent), Privacy (switch with an explicit label), AI agents (tabs), Become an organizer (request flow → pending state).
- **Organizer check-in:** a two-column layout. The ink panel has an event selector (with count and format), a **big "Scan QR" primary target**, the code input, kind chips with icons, and Sign. The right column has the event summary (signed / on-chain / waiting + Anchor all) and a compact list of signed marks (name, kind, state, action).
- **Organizer events:** stat row → event table-list (date block, title, format chip, marks count, "Open check-in") → new event form with a format segmented control (In person / Online / Not set).
- **Organizer perks:** perk builder (title, description, rule composer: "at least [N] [any|kind] marks at [any|in-person|online] events [on-chain only]", up to 3 rules, optional spot limit, live preview sentence) → own perks with claim counts, a progress bar of spots, an expandable claimers list (name, code, date) and Archive.
- **Moderator:** summary stats (waiting, oldest request) → queue of review cards (org, requester, email, link with domain, note, a verified-outside checkbox, Approve) → Perks tab: all active perks, read-only, with Archive.
- **Public profile / validator:** a topo hero with a large avatar, name, @username, wallet (short, copy, explorer), a **verification banner** ("Check against Stellar" → match / mismatch with counts and time), stats, an "At a glance" sentence list, the shared Passport (filters + passes), and the Genomap-vs-Stellar report with legend. Share and copy-link actions sit in the hero.

## Scales
- **Spacing:** the 4 px base `--sp-*`. App rhythm: `--app-gap` 24–32 px between sections, 16 px between cards in a grid, 20–28 px card padding.
- **Radius:** 6 (tags) · 10 (small buttons, inputs inside cards) · 14 (buttons, inputs) · 18 (passes, panels) · 22 (cards) · 32 (hero sheets).
- **Type:** page title `--fs-xl`→`--fs-2xl` for app headers (not `--fs-3xl`). Section title `--fs-lg`. Body 16, meta 13, mono micro 11 for labels and coordinates. Stats use display 800 with tabular numbers.
- **Elevation:** hairline + `--shadow-1` at rest, `--shadow-2` on hover/raised, and the stamp offset only for buttons and the search bar.

## Component inventory (new or changed)
`AppShell`, `SideNav`, `TabBar`, `PageHeader`, `Panel`, `Stat`/`StatRow` (count-up), `Avatar`, `RoleBadge`, `CopyButton`, `Empty`, `Skeleton`, `Segmented`, `KindTag` (icon + label), `Pass` (credential card), `Passport` (stats + filters + grid/timeline), `TrailList` (helix timeline, now with passes), `VerifyReport` (banner + comparison table + legend), `PerkCard`, `RuleRow` (progress), `PerkComposer`, `OrgPerkRow`, `RequestCard`, `AgentSetup` (tabs: Claude Web / Claude Code / Codex, numbered steps). Icons come from one sprite in `ui.jsx` (24 px grid, 1.8 stroke, round caps).

## Motion
- **Arrivals:** sections rise 8 px and fade in (`--dur-3`, `--ease-out`), staggered 40 ms. Stats count up over 700 ms. Skeletons shimmer while loading.
- **Hover/press:** passes lift 2 px and tilt (perspective 900 px, ±3°) while a diagonal sheen slides across on-chain passes. Buttons keep the stamp press.
- **Celebrate only real proof:** a freshly signed mark ignites. Claiming a perk reveals the code with a short "tear" animation.
- **Reduced motion:** every transform and animation collapses to its end state (`prefers-reduced-motion` resets durations, and tilt and sheen are disabled).

---

## Round 2: "less loaded" (information-architecture pass)

**Why.** The owner's feedback was that the app felt too loaded, cramped and full. The audit (`IA.md` §1) found:
- 7 to 20 controls per screen;
- up to 17 bordered boxes and 10 headings on one page;
- 9 to 10 type sizes per screen;
- phone pages 2,000 to 3,000 px tall.

**What changed** (full map in `IA.md`; patterns in `COMPONENTS.md`):

- **Progressive disclosure everywhere.** Details live in sheets: a drawer on desktop, a bottom sheet on phones, a dialog for small tasks. This covers mark details, sharing, "Check on Stellar", perk details and claiming, the event picker, new event, moderator review, the agent guide and confirms.
- **One primary action per screen.** Only the primary button keeps the stamp; everything else is a quiet `gm-btn--soft`.
- **Home is one spotlight.** It shows the single next step (finish setup → a perk you unlocked → show your code), a facts line and the latest mark. It replaces the stat row, the next-steps card, three passes, the perks teaser and the code card.
- **Account is a hub.** It has rows for profile, wallet, AI agents and organizer, each with its own small page. Setup became its own 3-step route (`/app/setup`).
- **Trail is rows, not passes.** The full pass appears only inside the mark sheet. The grid/timeline toggle was removed. Chips appear only when there are 2 or more kinds.
- **Organizer:**
  - Check-in is titled by the event; the event is changed in a picker sheet.
  - "Just signed" shows the last 5 marks (3 on phones) plus "See all", which goes to the event page.
  - Perks are created in a 3-step composer; claims live in the perk sheet.
- **Moderator.** A queue of rows plus a review sheet that steps to the next request after Approve.
- **Agents.** "Pick your AI app" opens a 3-step guide. The personal key sits behind a disclosure.
- **Public profile.** A hero with one action ("Check against Stellar"), a verdict, a one-sentence summary and the passport. The table is one tap away in a sheet.
- **Removed:** the `Stat`/`StatRow` count-up stats, role badges, the phone identity strip and `window.confirm`.
- **Palette.** Two supporting tints were added without adding a hue: `--blaze-wash` for the spotlight and `--dusk*` for "What's this?" help. Values and contrast are in `DESIGN.md` §3.
- **Type.** 7 sizes or fewer per screen (`DESIGN.md` §4).
