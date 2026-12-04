# Handoff: the "less loaded" app redesign

**Branch:** `claude/practical-ptolemy-y4bdvr`.

**Commits so far:**
- `96d9e51` and `264e3ff` (WIP)
- `30373b0` (docs)

This round's final edits are uncommitted in the working tree: IA.md counts, HANDOFF.md, and the screenshots refresh.

**State at hand-off:**
- `npx vite build` compiles.
- `npm test` passes, 25 of 25.

Read these first:
- `design/IA.md`: audit, site map, flows, budgets and measured counts.
- `design/COMPONENTS.md`: patterns.
- `design/DESIGN.md`: brand book with the real tokens and their contrast.

## (a) Done

**Information architecture.** It is fully implemented as described in `IA.md` §2–3.
- Tabs per role:
  - Builder: Home · Trail · Code · Perks · Account.
  - Organizer: Check-in · Events · Perks · Trail · Account.
  - Moderator: Requests · Perks · Account.
- The Account hub has sub-pages, and setup is the 3-step `/app/setup` route.
- These open in sheets: marks, share, "Check on Stellar", perks, event picker, new event, review, agent guide and confirms.
- The perk composer has 3 steps.
- The moderator review sheet moves on to the next request automatically.

**Components and patterns** live in `web/src/kit.jsx`, `web/src/marks.jsx` and `web/src/styles/flow.css`, and are documented in `COMPONENTS.md`.
- Sheet (bottom sheet, drawer or dialog)
- useConfirm
- Stepper
- Disclosure
- Help
- ListGroup and ListRow
- SectionCard
- Spotlight
- Facts
- toasts
- MarkRow, StateGlyph and MarkSheet
- the soft vs. primary button rule

**Tokens.** `--blaze-wash` and `--dusk`, `--dusk-ink`, `--dusk-soft` are in `web/src/styles/tokens.css` and `design/tokens.css`, both of which keep their CRLF line endings. Values, contrast numbers and the palette rules are in `DESIGN.md` §3.

**This round:**
1. **Public screens after the CSS prune.** I shot signin, join, developers, glossary and 404 in light and dark at 1440 and 390, and fixed two regressions:
   - `.num-steps__n`: the numbered circles on /developers were back to plain numbers.
   - `.id-hero__meta`: the handle and wallet row on the profile.

   A script then confirmed that no class used in the JSX lost its CSS. I also fixed glossary cards whose content was stretching vertically (`align-content: start`).
2. **Budgets.**
   - Public profile: 10 → 6 type sizes.
   - Ceremony: 8 → 7. The press-and-hold logic is untouched.
   - Check-in at 390: 1255 → 1202 px. "Change event" now sits next to the date, the card is tighter on phones, and "Just signed" is capped at 3 rows on phones, with "See all" on phones whenever there are more than 3.

   Every screen in `IA.md` §1 "After" now meets the §4 budgets.
3. **Docs.**
   - `DESIGN.md` was restructured: file index, supporting tints and palette rules, contrast for the new pairs, the type budget, app rhythm and sheet motion. Components moved to `COMPONENTS.md`, the app structure points to `IA.md`, and §11 was updated.
   - `REDESIGN.md` got a "Round 2" section.
   - `PERSONAS.md` got a table of where each affected persona now lands.
   - `IA.md` is in sync: counts, check-in on phones, profile budget, empty-state table and toast placement.
4. **States captured and fixed:**

   | State | Fix |
   |---|---|
   | Setup step 3 | |
   | Composer steps 2 and 3 | |
   | Claimed perk (ClaimStub) | |
   | Claim toast | On phones, toasts move to the top while a sheet is open, because they were covering the sheet. |
   | New-event toast | |
   | Empty check-in | |
   | Empty events | Clearer copy, EN and ES. |
   | Empty organizer perks | There were two primary buttons; the header one is now hidden. Copy in EN and ES. |
   | Empty moderator queue | The title repeated "All caught up"; copy in EN and ES. |
   | Empty trail | |
   | All perks locked | |
   | Organizer request pending | |

   Also, inside sheets `gm-btn--secondary` is now soft. The Copy button on the claim stub was stamped because sheets render outside `.app`.
5. **`design/screenshots/`** is down from 13 MB to about 3.2 MB.
   - 23 new `app-*` captures: light and dark, 1440 and 390, Spanish at 360, plus sheets, steps, empty states and toasts.
   - Old `app-*` removed.
   - `hero-*` and `preview-*` kept, re-encoded to 128 colors, with the previews at half size.

**Verified:**
- Shots of every screen and sheet, light and dark at 1440 and 390, plus a Spanish sample at 360.
- The keyboard script in 8 sheets, run again after this round: focus trap, Escape (topmost sheet only), focus return, inert background, scroll lock.
- No console errors besides the expected 401 on `/api/me` when signed out and the 404 on `/v/nobody`.
- EN and ES have the same keys; no static `t()` key is missing.

## (b) In progress
Nothing.

## (c) To do (optional polish, nothing blocks)
- `useStored` in `kit.jsx` is unused. `Gloss` in `ui.jsx` is used only by the ceremony and could become `Help`.
- The stepper labels wrap to 2 lines at 360 in Spanish. That is acceptable, but they could be shortened on phones.
- The empty moderator queue was captured by answering the queue call with zero requests, because the demo queue is shared state. A real empty queue renders the same component.
- `.steps` in `product.css` also matches the Landing "How it works" list, so its 4 steps lay out in 3 columns. This has been there since 3ad8e9d. The Landing is out of scope, so it is left for the owner to decide.

## (d) How to resume
```bash
cd /home/user/genomap
npx vite build      # dist/ (git-ignored)
npm test            # 25 tests
```

The tools live outside the repo in `/tmp/claude-0/-home-user-genomap/cb62196c-f75f-5394-a36e-ccf638386049/scratchpad/ia/`. That folder may be cleared by a reboot. If so, recreate the scripts from the descriptions below.

- **`demo.mjs`:** `createPilot` from `server/app.js` with an in-memory DB and a fake Stellar adapter.
  - Seed users: valeria (builder with 7 marks), diego (new), lucia (no wallet), mateo and ines (organizers), olga (organizer with no events), nina (username and wallet, no marks), camila, rita (recruiter), tomas, sofia, mod.
  - Seed data: events, marks and perks.
  - It writes `cookies.json` and serves `dist/` on `http://127.0.0.1:4173`.
  - Restart it to reseed: `pkill -f "node demo.mjs"; node demo.mjs &`
- **`shoot.cjs <out> [regex|all] [light,dark] [1440,390] [en|es]`:** route list plus click actions that open sheets. `FULL=0` captures the viewport only. It reports page errors and horizontal overflow.
- **`states.cjs <out> [themes] [widths] [regex]`:** setup step 3, composer steps, claimed perk, empty states, request pending, toasts. The toast shots change the demo data, so they run last; reseed afterwards.
- **`count.cjs <label> [width]`:** controls, fold, boxes, type sizes, headings and height per route in `screens.json`.
- **`kbd.cjs`:** the keyboard check for sheets.
- **`sizes.cjs <user|-> <url> [width]`:** lists each font size and the elements that use it.
- Never run `playwright install`; Chromium is already present.

## (e) Not verified
- A real Freighter or WalletConnect link. The demo has no wallet extension.
- Scanning a QR code with a real camera.
- Real anchoring and verification on Stellar. The demo uses a fake adapter.
- Screen readers (VoiceOver, NVDA). Only the ARIA structure and keyboard behaviour were checked.
- Safari and Firefox. Only Chromium was used; the toast placement uses `:has()`.
- Full-page phone screenshots show the fixed tab bar part-way down the page. That comes from the capture method, not the layout.
