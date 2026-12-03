# Handoff: the "less loaded" app redesign

**Status:** committed and pushed on `claude/practical-ptolemy-y4bdvr`. The code is in commit `96d9e51` ("wip(ux)…") and these docs in the commit after it. The branch is **not merged to `main`**.

**State when work stopped:**
- `npx vite build` compiles.
- `npm test` passes (25 of 25).

Read `design/IA.md` first. It holds the audit, the target site map, the flows and the per-screen budgets.

## (a) Done

### Information architecture, implemented

- **Navigation per role:**
  - Builder: Home · Trail · Code · Perks · Account.
  - Organizer: Check-in · Events · Perks · Trail · Account.
  - Moderator: Requests · Perks · Account.
  - The role badge and the phone "app-strip" were removed.
- **Settings became an Account hub** (`/app/account`) with these sub-pages:
  - `profile`
  - `wallet` (not shown to the moderator)
  - `agents`
  - `organizer` (builder only)
  - `/app/settings` and `#agent` redirect to the new pages.
- **Setup moved to its own route, `/app/setup`.** It is a 3-step Stepper: username → wallet ceremony → first mark.
- **Home:** one spotlight (the next step), a facts line, and the latest mark. A recruiter sees a search spotlight with rows instead.
- **Trail:** mark rows on the helix. The details, proof hash and tx link moved into a MarkSheet. Share is a dialog. "Check on Stellar" is a drawer that shows the verdict first.
- **Code:** a centered ticket only.
- **Perks:**
  - Builder: a filtered list, with a sheet for details and claiming.
  - Organizer: a list with a sheet (rules, claims, archive with confirm), plus `/app/perks/new`, a 3-step composer, and `/app/perks/available`.
  - Moderator: the same list, in read and archive mode.
- **Organizer check-in:** the event name is the page title. The event is changed in a picker sheet. Below the form, "Just signed" shows the last 5 marks with "See all".
- **Organizer events:** a list. The new-event dialog opens with `?new=1`. The detail page is `/app/events/:id`.
- **Moderator:** a queue of rows. ReviewSheet holds the facts, the note and an "I verified outside the app" checkbox, with Approve in the footer. After Approve it opens the next request automatically and shows a toast.
- **Agents:** an opt-in card, then a "Pick your AI app" list. Picking one opens a 3-step guide sheet. The personal key sits inside a Disclosure. `window.confirm` was replaced by `useConfirm`.
- **Public profile:** a hero with the verify button. After checking, it shows the verdict plus a "See mark by mark" sheet. It also has a one-sentence summary and the passport.

**Logic kept unchanged:** API calls, session, wallet connect and ceremony, OAuth consent, QR scanner, anchoring, and perk rules. `server/` and `mcp/` were not touched.

### New components and patterns

- `web/src/kit.jsx`:
  - Sheet (bottom sheet / drawer / dialog, with focus trap, Escape, scroll lock, inert background and focus return)
  - useConfirm
  - Disclosure
  - Help ("What's this?")
  - Stepper
  - ListGroup and ListRow
  - SectionCard
  - BackLink
  - Facts
  - ToastProvider and useToast
  - useStored
- `web/src/marks.jsx` (rewritten): MarkRow, StateGlyph, MarkSheet, TrailList, TrailFacts, Passport (chips appear only when there are 2 or more kinds), VerifyReport, VerifyVerdict.
- `web/src/styles/flow.css` is a new layer, loaded last:
  - soft buttons
  - sheets
  - stepper
  - list rows
  - section cards
  - spotlight
  - mark rows
  - verdict
  - profile hero
  - toasts above the tab bar
  - calmer spacing (`--flow-gap`)
  - reduced-motion rules

### New tokens

These were added to `web/src/styles/tokens.css` and `design/tokens.css`. Both files keep CRLF line endings, as in the original. Each token appears in four blocks: light, dark media, `[data-theme=dark]` and the light island.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--blaze-wash` | #FFF3EA | #2A1E24 | spotlight background |
| `--dusk` | #5B5A8A | #9C9BD0 | help and info only (a lifted tint of the violet ink) |
| `--dusk-ink` | #3F3D66 | #C7C5EE | |
| `--dusk-soft` | #ECEAF4 | #2C2A3E | |

**Measured contrast:**

| Pair | Light | Dark |
|---|---|---|
| dusk-ink on dusk-soft | 8.52 | 8.39 |
| dusk on surface | 6.31 | 6.66 |
| text on blaze-wash | 16.95 | 14.12 |
| text-3 on blaze-wash | 5.16 | 5.63 |
| blaze-ink on blaze-wash | 5.65 | 7.70 |

### Files touched

- **New:**
  - `web/src/kit.jsx`
  - `web/src/pages/Account.jsx`
  - `web/src/styles/flow.css`
  - `design/IA.md`
  - `design/HANDOFF.md`
- **Modified:**
  - `web/src/main.jsx` (imports flow.css, adds ToastProvider)
  - `web/src/ui.jsx` (calmer PageHeader; removed the unused Role, Toast, useCountUp, Stat, StatRow and RoleBadge)
  - `web/src/marks.jsx`
  - `web/src/lib/copy.js` (new keys in EN and ES, at parity)
  - `web/src/pages/` Home, Agents, Organizer, Perks, Moderator, Validate, Ceremony
  - `web/src/styles/app.css` and `web/src/styles/product.css` (dead rules pruned; the backups are in the scratchpad, see section d)
  - `web/src/styles/tokens.css`
  - `design/tokens.css`

### Verified with screenshots

The checks ran against the demo server:
- light and dark at 1440 and 390
- ES at 360 for a sample of screens

These shots were looked at and fixed where needed:
- Builder: home, mark sheet, trail, share, verify, perks, perk sheet, code, account hub, profile, wallet, agents, organizer request
- New user: setup step 1, ceremony (step 2)
- Organizer: check-in, event picker, events, new event, event detail, perks, perk sheet, archive confirm, composer step 1, perks/available, trail, account
- Moderator: queue, review sheet, perks, account
- Recruiter: home, agents, guide
- Public: profile, profile after verify, validate, OAuth

**Keyboard checks (scripted):** these sheets were tested at 1440 and 390:
- mark sheet
- share
- perk sheet
- event picker
- review
- agent guide
- new event
- stacked confirm

In every one, opening put focus inside the sheet, `#root` became inert, scroll locked, Tab and Shift+Tab stayed inside, focus was visible, Escape closed only the topmost sheet, and focus returned to the trigger.

**Console:** no errors, apart from the expected 401 from `/api/me` when signed out and the 404 on `/v/nobody`.

## (b) In progress

- After the dead-CSS prune, the full re-shoot ran again. The Landing at 1440 light was viewed and is intact; its pruned rules were not Landing classes, which was checked by diffing class lists. The other public screens (signin, developers, glossary) were not looked at again after the prune.
- Nothing is half-edited in the source. The build and tests are green.

## (c) To do, in priority order

1. **Check the CSS prune for regressions.** Compare `landing-*`, `signin`, `validate`, `developers`, `glossary` and `oauth` against `scratchpad/ia/before/`. If something broke, the unpruned copies are `scratchpad/ia/product.bak` and `scratchpad/ia/app.bak`. Diff them to find the rule.
2. **Update the docs:**
   - Restructure `design/DESIGN.md`:
     - add the tokens above with their contrast
     - add the patterns (Sheet, Stepper, ListRow, Spotlight, Help, Facts, soft vs. primary button)
     - add the app structure per role, linking to IA.md
     - remove the stat-row and role-badge guidance
   - In `design/REDESIGN.md`, add a short "Round 2: less loaded" section.
   - In `design/PERSONAS.md`, touch only the lines that reference "Settings", the stat boxes or the inline review.
3. **Refresh `design/screenshots/`** (13 MB now). Replace the obsolete `app-*.png` with a small set of new shots: builder home, mark sheet, trail, perk sheet, account, setup, org check-in, review sheet, agent guide, profile, plus a dark and a 390 sample. Keep each one small (`FULL=0`, 1x). Delete the old app shots.
4. **Budget gaps against IA.md:**
   - Public profile: 16 controls, 10 font sizes. Target 7 or fewer sizes. Unify the hero type: the kicker, wallet chip and summary use their own sizes.
   - Org check-in at 390: 1255 px. "Just signed" sits partly under the tab bar in full-page shots; it is fine when scrolling. Consider collapsing it to 3 rows on phones.
   - Ceremony: 8 font sizes. It uses the large display title from Ceremony.jsx. Consider the standard section-card title.
   - The Stepper at 360 in ES wraps its labels to 2 lines. That is acceptable, but labels could shorten on phones.
5. **Screens not shot after the redesign:**
   - setup step 3 (first mark)
   - the composer's steps 2 and 3 and the publish result
   - the perk sheet after a claim (the ClaimStub)
   - an organizer request in "pending" state (Stepper)
   - toasts
   - the agent guide's steps 2 and 3 with a key created
   - the recruiter "turn off" confirm
   - empty states: an organizer with no events, a builder with no perks, a moderator with an empty queue
6. **Minor items:**
   - `useStored` in kit.jsx is unused. Delete it or use it.
   - `Gloss` in ui.jsx is still used by the ceremony and could move to `Help`.
   - The perk-sheet description from seed data is not translated. That is seed data, not UI copy.

## (d) How to resume

```bash
cd /home/user/genomap
npx vite build          # outputs to dist/ (git-ignored)
npm test                # node test runner, 25 tests
```

**Demo server and screenshots.** The tools are in the session scratchpad. They may be gone after a reboot; if so, recreate them from the description below.

Scratchpad folder: `/tmp/claude-0/-home-user-genomap/cb62196c-f75f-5394-a36e-ccf638386049/scratchpad/ia/`

**`demo.mjs`:** an in-memory demo with a fake Stellar adapter and seed users. It writes `cookies.json`.
- Seed users: valeria, diego, lucia, mateo, mod, rita and others.
- Start: `pkill -f "node demo.mjs"; node demo.mjs &`
- It serves `dist/` on `http://127.0.0.1:4173`.
- It imports `createPilot` from `server/app.js`. It boots an in-memory DB, seeds the users, events, marks and perks, logs each user in, and saves their cookies.

**`shoot.cjs`:** `node shoot.cjs <outdir> [regex|all] [light,dark] [1440,390] [en|es]`
- Each entry is `[name, user, url, optional async action]`. The actions click to open sheets.
- It reports page errors and horizontal overflow.
- Example: `node shoot.cjs es "builder-home$|org-checkin" light 360 es`
- Never run `playwright install`. Chromium is already installed.

**`count.cjs <label> [width]`:** counts the controls, fold, boxes, font sizes, headings and height for the routes in `screens.json`.

**`kbd.cjs`:** the keyboard test for sheets (trap, Escape, focus return, inert, scroll lock).

**Check first:**
1. Rebuild.
2. Restart the demo.
3. Run `node shoot.cjs after all light,dark 1440,390` and look at the landing shots and two app screens per role.
4. Run `node kbd.cjs`.

## (e) Known issues and what is not verified

- **Not verified:**
  - Real Freighter or WalletConnect linking (the demo has no wallet extension).
  - Camera QR scanning (no camera in headless mode).
  - Real Stellar anchoring and verification (the demo uses a fake adapter).
  - Screen readers (VoiceOver / NVDA). Only the ARIA structure and keyboard behaviour were checked.
  - Safari and Firefox: only Chromium was used.
- Full-page screenshots show the fixed tab bar in the middle of long phone pages. That is an artifact of the capture, not a layout bug.
- Pre-existing at 3ad8e9d: `.steps` in `product.css` (lines ~134–136) also matches the Landing "How it works" list. As a result the 4 Landing steps lay out in 3 columns, leaving one orphan card. The pruned CSS does not touch it. The Landing is out of scope, so this was left as is and is only flagged for the owner.
- In the original design, the check-in card is inverted in dark mode (a light card). This was kept on purpose.
