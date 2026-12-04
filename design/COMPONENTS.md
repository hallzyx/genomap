# Genomap components and app patterns

This document is the companion to `DESIGN.md`, which covers the brand: concept, color, type and motion. It describes the building blocks in two layers:

1. **`components.css`**: framework-agnostic `gm-*` classes. Both `preview.html` and the app use them.
2. **The app layer** (`web/src/kit.jsx`, `web/src/marks.jsx`, `web/src/styles/flow.css`). These patterns keep every signed-in screen to one job and one primary action. They came out of the "less loaded" pass; see `IA.md` for the budgets they enforce.

`web/src/styles/` loads in this order: `tokens.css` → `components.css` → `app.css` → `product.css` → **`flow.css`** (loaded last). Never hard-code a color; use tokens.

---

## 1. `components.css` (`gm-*`)

| Component | Classes | Notes |
|---|---|---|
| Buttons | `.gm-btn` + `--primary`, `--secondary`, `--ghost`, `--danger`, `--sm`, `--lg`, `--block`, `--hold` | Stamped: a 3 px hard ink offset that collapses on press. **In the app only the primary keeps the stamp**; see `--soft` below. `--hold` is press-and-hold with a progress strand along the bottom: JS sets `--hold` (0…1) and `data-done`. It works with Space and Enter. |
| Cards | `.gm-card`, `--raised`, `--ink` | Used on the public pages (Landing, auth, developers). The app uses `.section-card`. |
| Inputs | `.gm-field`, `.gm-input` (`--mono`), `.gm-select`, `.gm-textarea`, `.gm-field--error/--ok`, `.gm-search`, `.gm-check`, `.gm-switch` | On focus: ink border plus a 3 px focus ring. |
| Segmented | `.gm-seg` | Theme, language and filters (perks). |
| Status pills | `.gm-pill--verified / --onchain / --pending / --failed / --neutral` (`--lg`) | Each has its own edge pattern and glyph. In the app, rows use `StateGlyph`; the mark sheet shows the state as the ticket's stamp (see `DESIGN.md` §7.6). |
| Role tags | `.gm-role`, `--won`, `--staff`, `--speaker` | |
| Toast, banner | `.gm-toast(--onchain/--failed)`, `.gm-banner--failed/--pending/--onchain` | The app's toasts come from `useToast` (§2). |
| Empty state | `.gm-empty` (+ `__art`) | A dashed path that leads off toward a future node. Wrapped by `Empty` in `ui.jsx`. |
| Glossary tooltip | `.gm-gloss` | Still used by the ceremony. New UI uses `Help` (§2). |
| Trail | `.gm-node` (state modifiers, `--new`, `--lg`, `--future`), `.gm-trail` | The helix spine is an SVG measured from the real node positions (`TrailList`). The strands cross exactly on every node. In the app, nodes are centered on each row (`top: 50%`). |
| Ceremony | `.gm-ceremony`, `.gm-knot`, `.gm-wallet-card` | The press-and-hold wallet link. |
| Data | `.gm-compare`, `.gm-tick--ok/--wait/--miss`, `.gm-code` | The "Check on Stellar" table and the agent snippets. `.gm-code` is sunken paper (`--surface-2`, ink text) in both themes, never a black slab; `--ok` is a soft tick with a solid edge. |
| Misc | `.gm-avatar`, `.gm-skel`, `.gm-topo`, `.gm-label`, `.gm-addr` | |

---

## 2. App patterns (`kit.jsx` + `flow.css`)

### Buttons: one stamp per view
- **Primary** (`gm-btn--primary`): blaze with an ink edge and the stamp. Use **one per view**, plus one in a sheet's footer.
- **Soft** (`gm-btn--soft`, which `.app .gm-btn--secondary` also maps to): surface fill, a 1.5 px `--line-strong` edge, no offset shadow. Use it for every secondary action.
- **Danger** (`gm-btn--danger`): no stamp. Use it only inside confirms.

### Sheet: dialog, drawer and bottom sheet
`<Sheet open onClose title kicker kind="drawer"|"dialog" size="sm" footer>`

| Viewport | `drawer` (default) | `dialog` |
|---|---|---|
| < 48rem | bottom sheet with a grip, 24 px top radius, max 92dvh | bottom sheet |
| ≥ 48rem | right drawer, `min(30rem, 100%)` wide, full height | centered, `min(32rem, 100%)` (`sm`: 26rem) |

**Behaviour** (verified with a keyboard script in each sheet):
- It renders in a portal and sets `#root` to `inert`.
- Focus goes to `[data-autofocus]`, or to the panel when none is marked.
- Tab and Shift+Tab stay inside the sheet.
- Escape closes only the topmost sheet in a stack.
- Body scroll is locked, with the scrollbar width padded so the page does not jump.
- On close, focus returns to the trigger.
- The footer holds the sheet's primary action and stays visible while the body scrolls.

**What each sheet is used for:**
- Drawers: mark details, perk details, event picker, review request, "Check on Stellar", agent guide.
- Dialogs: share, new event, confirms.

### Confirm
`const [confirmEl, ask] = useConfirm();` then `await ask({ title, body, confirm, cancel, danger })` resolves to `true` or `false`. It replaces `window.confirm`. When `danger` is set, **focus starts on Cancel**.

### Stepper
`<Stepper steps={[…]} current={i} label>` draws knots on a strand.

| State | Look |
|---|---|
| Done | Ink filled, with a check. |
| Current | Blaze with an ink edge; the label is bold. |
| To do | Outlined; the connector is dashed. |

Screen readers hear "· Done / Current step / Not started". It is used in setup (3 steps), the perk composer (3), the organizer request (pending) and the agent guide (3).

### List rows
- `<ListGroup label>` renders `ul.list-group`: one bordered surface with hairlines between rows.
- `<ListRow to|onClick icon|lead title meta trailing chevron current tone>` is a row of at least 64 px: an icon tile, title, meta, an optional trailing element and a chevron.
- `.list-row--spot` gives a row the blaze-wash background.
- `.is-current` draws an inset blaze bar on the left edge.
- **This is the default for any list that leads somewhere:** account hub, events, perks, the moderator queue, AI apps.

### Section card
`<SectionCard title lead actions tone>` is one quiet surface per job: a 1 px `--line` border, `--r-lg` radius, no shadow. Use at most 3 per view.

### Spotlight
`.spotlight` (Home) holds the **one next step**: a 48 px blaze icon tile, a kicker in `--blaze-ink`, a title, a body and the primary action. The background is `--blaze-wash`. The recruiter variant (`.spotlight--search`) holds the search bar.

### Facts line
`<Facts items={[[7, "marks"], [1, "win"]]}>` puts numbers in a sentence instead of stat boxes: values in display 750 weight, labels in `--text-2`. It replaced the old `Stat`/`StatRow`, which were deleted.

### Help ("What's this?")
`<Help term="wallet" />` shows a plain-language explanation from `glossary.terms.<term>` when clicked, without leaving the page.
- The button is a dusk "?" plus the label "What's this?" / "¿Qué es esto?".
- The explanation appears below it in a `--dusk-soft` box.
- `compact` renders only the "?", with an `aria-label`. Use it inside tight labels such as `dt`.
- **Dusk is for help and neutral info only, never for status.**

### Disclosure
`<Disclosure label>` is a "Show more" toggle with a rotating chevron and `aria-expanded`/`aria-controls`. Use it for anything advanced: the personal API key, "Use another wallet".

### BackLink and PageHeader
- `<BackLink to>`: a chevron plus the parent's name, on every sub-page.
- `<PageHeader kicker title lead actions>`: the kicker is mono micro text in `--text-3`. Keep header actions to at most 2, both soft.

### Toasts
`const toast = useToast(); toast(title, detail?, tone?)` renders a `gm-toast` in a portal, bottom-center. On phones it sits above the tab bar. It disappears after 7 s and uses `role="status"`. Use it for confirmations that change something: claimed, approved, created, request sent.

### Marks (`marks.jsx`)

| Component | What it is |
|---|---|
| `MarkRow` | One row per mark: a kind tile, title, "Kind · Organizer · Date" and a `StateGlyph`. Winners get a gold wash. The row is a button that opens `MarkSheet`. |
| `StateGlyph` | Shape first, then a label: on-chain is a ringed ink knot, verified an outlined check, pending a dashed spinner, failed a broken dashed "!". Below 26rem the label is visually hidden and stays available to screen readers. |
| `MarkSheet` | The sealed ticket (`Pass` + `Stamp` + `Barcode`, see `DESIGN.md` §7.6), "View on Stellar" and the caller's `action`, then two disclosures: "What does this stamp mean?" (with `Help`) and "Full proof" (full commitment, transaction hash, copy). Technical data lives **only** here. |
| `Passport` | Filter chips (shown only when there are 2 or more kinds) and the `TrailList` on the helix. |
| `VerifyVerdict` / `VerifyReport` | One-sentence verdict first, then the comparison table, legend and contract link. |

### Console (`Static.jsx`, `.console` in `product.css`)
The pattern for showing code to people. **One console per screen**, never stacked code blocks.
- A head with tabs (`role="tablist"`, arrow keys, Home/End; the selected tab has a raised surface and a blaze-ink icon) and one soft **Copy** for the visible tab.
- The panel: `--surface-2` with ink text, line numbers in `--text-3`, the light syntax set from `DESIGN.md` §3, `max-height` with its own scroll, wraps instead of overflowing the page.
- A one-line note under the code (lock / Stellar / eye icon in dusk): what the reader should take from this tab.
- On `/developers` the tabs are Request · Response · MCP. Short one-off commands inside sheets keep using `Snippet` (`.gm-code`, same light surface).

### Flow emblem (`/developers`, `.flow`)
Three stations (agent in dusk, Genomap mark on paper, Stellar as a plum-night coin with a ring) joined by a short two-strand helix with a blaze knot; mono labels `GET` and `/verify` on the links. Horizontal from 36rem, vertical on phones. Decorative (`aria-hidden` links, `figcaption` for screen readers); the knot pulses only with `prefers-reduced-motion: no-preference`.

### Utility classes (`flow.css`)
`.block` (title and content group), `.note` / `.note--info`, `.facts-dl`, `.quote`, `.decide`, `.wallet-state`, `.whoami`, `.perk-icon--{state}`, `.chip`, `.verdict`, `.summary`, `.profile-hero`, `.tally`, `.only-phone`.

---

## 3. Rules of thumb
- **One primary per view.** If you need a second, the screen is doing two jobs: split it into a sub-page or a sheet.
- **Rows over cards.** A list of things you can open is a `ListGroup`, not a grid of cards.
- **Details on demand.** Hashes, transactions, contracts and per-rule progress go in a sheet or a disclosure.
- **Numbers in sentences.** Use `Facts`, never a row of boxed stats.
- **Every sheet has a title, and its primary action sits in the footer.**
- **No new font sizes.** Use the scale in `DESIGN.md` §4. A screen uses 7 sizes or fewer.
