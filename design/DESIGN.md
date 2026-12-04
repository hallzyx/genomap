# Genomap brand book

> **Your path is your proof.** / **Tu camino es tu prueba.**

Files in this folder:

| File | What it is |
|---|---|
| `logo-mark.svg`, `logo-wordmark.svg` | Full-color logo. Switches to the night palette by itself under `prefers-color-scheme: dark`. |
| `logo-mark-mono.svg`, `logo-wordmark-mono.svg` | Single-ink versions (ink on light, paper on dark). |
| `favicon.svg` | Ink tile with thicker strands. Readable at 16 px on light and dark browser tabs. |
| `tokens.css` | Design tokens: color for light and dark, fonts (with the Google Fonts `@import`), type scale, spacing, radii, elevation, motion. |
| `components.css` | Framework-agnostic `gm-*` classes and signature keyframes. |
| `COMPONENTS.md` | Components and app patterns: `gm-*` classes, plus the app layer (Sheet, Stepper, ListRow, Spotlight, Help, Facts, toasts, mark rows). |
| `IA.md` | Information architecture: cognitive-load audit, site map per role, key flows and per-screen budgets. |
| `HANDOFF.md` | Current state of the redesign work and how to resume it. |
| `PERSONAS.md`, `REDESIGN.md`, `AUDIT.md` | Who we design for, the redesign rounds, and the first UX audit. |
| `preview.html` | Living style guide plus mock screens. Open it straight from disk; no build step. Supports `?theme=light|dark` and `?lang=en|es`. |
| `contrast.cjs` | The script that produced the contrast table below (`node contrast.cjs`). |
| `screenshots/` | Small (128-color) captures, about 3 MB in total. `hero-*` is the Landing hero. `preview-*` is the full `preview.html` style guide at half size. `app-*` is the signed-in app after the "less loaded" pass (1440, 390, and Spanish at 360), including sheets, steps, empty states and toasts. |

This file is the **brand book**: concept, logo, color, type, layout, motion and accessibility. How screens are put together lives in `COMPONENTS.md`, and which screen does what lives in `IA.md`.

---

## 1. Concept

### The name story
**Genoma + map.** A genome is the one thing about you that can't be copied. A map is the record of where you've been. Genomap puts the two together: **every event you show up to leaves a mark, and over time those marks twist into a builder genome nobody else has.**

The idea that holds the system together is **two strands crossing**:

- The **blaze strand** (orange) is **your effort**: the events you attend, win or help run.
- The **ink strand** is **the proof**: the organizer's signature and the anchor on Stellar.
- **Where they cross, a mark is made.** Every record is a node sitting on a crossing.

Early on, your trail is a single line. As verified marks pile up, the line splits into two strands that wind around each other until it reads as a helix. The hero animation shows exactly that, and the same logic shows up in the logo, the trail spine in lists, the wallet "knot" and the stepper.

A second, grounded metaphor sits underneath: **trail blazes**, the paint marks hikers leave on trees to show the way. That's where the orange comes from, and why records are called **marks** (*huellas*).

### Personality
| We are | We are not |
|---|---|
| Warm, proud of effort ("You won. It's on record.") | Crypto-bro hype ("WAGMI", "to the moon") |
| Plain-spoken, beginner-first | Jargon-first ("Soroban tx hash anchored to ledger") |
| Confident about trust | Corporate-cold ("Credential issuance successful") |
| Latin American by default, global in reach | A translated afterthought |
| Careful about permanence | Casual about irreversible steps |

### Voice rules
1. **Human words first, technical word second, in a tooltip.** Say "anchored on Stellar", then gloss "anchor".
2. **Name the person, the event and the place.** "Hack Pacífico · Santiago · won" beats "Credential #42".
3. **Failure messages always say three things:** what happened, whether the user's data is safe, and who acts next.
4. **No exclamation marks in errors.** Be calm. Save celebration for real wins.
5. **Spanish is written, not translated.** It's informal *tú*, neutral LatAm, with no Spain-only idioms. The UI picks Spanish when `navigator.language` starts with `es`, otherwise English, and shows a visible EN/ES switch.

### Core vocabulary
| EN | ES | Meaning |
|---|---|---|
| Mark | Huella | A record of one event (attended / won / staff / speaker) |
| Trail | Rastro | All your marks, in order |
| Verified | Verificado | Signed by an approved organizer and stored in Genomap |
| On-chain / Anchored on Stellar | En Stellar / Anclado en Stellar | Written to the Soroban contract |
| Anchoring… | Anclando… | Signed, waiting for the network |
| Didn't anchor | No se ancló | Anchoring failed; the record is still safe; we retry |
| Anchor wallet | Wallet ancla | The permanent Stellar wallet linked to a profile |
| Check-in code | Código de check-in | Code or QR the organizer shows at the event |

### Sample microcopy for key states
| State | EN | ES |
|---|---|---|
| Hero | Your path is your proof. | Tu camino es tu prueba. |
| Primary CTA | Start your trail | Empieza tu rastro |
| New mark toast | New mark on your trail · Anchored on Stellar just now | Nueva huella en tu rastro · Anclada en Stellar hace un momento |
| Pending | Anchoring your mark… Usually under a minute. It's already signed and safe. | Anclando tu huella… Suele tardar menos de un minuto. Ya está firmada y a salvo. |
| Failed anchor | This mark hasn't reached Stellar yet. Your record is safe in Genomap. We retry on our own; you don't need to do anything. | Esta huella aún no llegó a Stellar. Tu registro está a salvo en Genomap. Reintentamos solos; no tienes que hacer nada. |
| Mismatch | Doesn't match Stellar. One mark in Genomap isn't on the network. We've told the organizer; your profile only shows what checks out. | No coincide con Stellar. Una huella en Genomap no aparece en la red. Ya avisamos al organizador; tu perfil muestra solo lo comprobado. |
| Match | Matches the Stellar network · 6 of 7 marks checked on-chain · just now | Coincide con Stellar · 6 de 7 huellas comprobadas en la red · hace un momento |
| Empty trail | Your trail starts with one event. | Tu rastro empieza con un evento. |
| Wallet ceremony | This wallet becomes your anchor. For good. | Esta wallet será tu ancla. Para siempre. |
| Validator no match | No trail found for "@juan.dev". Check the spelling, or paste their wallet address (it starts with G). | No encontramos un rastro para «@juan.dev». Revisa el usuario, o pega su dirección de wallet (empieza con G). |
| 404 | This path doesn't lead anywhere. Yet. | Este camino aún no lleva a ningún lado. |
| Wrong check-in code | A few characters are missing. Codes look like LIMA-7K4Q. | Faltan caracteres. Los códigos se ven así: LIMA-7K4Q. |

---

## 2. Logo

**Mark:** two strands woven into a helix segment. One passes under at the top crossing and over at the bottom one (the gaps are real breaks in the stroke, so it stays transparent on any background). The blaze strand ends in a solid **node**: your latest mark, "you are here". All strokes are 6.5 / 64 units with round caps.

**Wordmark:** `genomap` in lowercase, hand-drawn monoline geometric letters that use the same stroke weight and round caps as the strands, so mark and word look like one drawing. **"ma" is blaze**: it's the syllable *genoma* and *map* share, the point where the two words cross.

| Use | File |
|---|---|
| Default (paper or auto dark) | `logo-wordmark.svg`, `logo-mark.svg` |
| Single color (on blaze, stamps, merch, embossing) | `*-mono.svg` |
| Browser tab, app icon | `favicon.svg` (ink tile, strands at 8 units, 16 px tested) |

**Rules**
- **Clear space** is one node diameter (≈ 15/64 of the mark height) on every side.
- **Minimum size:** mark 16 px (use the favicon tile below 24 px); wordmark 88 px wide.
- On blaze backgrounds, use only the mono ink version.
- Don't recolor the node, add gradients, rotate, or outline the mark. Don't set "Genomap" in a font in place of the wordmark.
- Inline use in UI: the strands carry classes `.i` (ink strand) and `.b` / `.n` (blaze strand and node), so CSS can theme them with `--strand` and `--blaze` (see the preview's `[data-wm]`).

---

## 3. Color

### Why these colors
- **Field Paper `#F5F0E6`**: warm survey paper, not sterile white. It tells you at once that this isn't another SaaS dashboard.
- **Survey Ink `#14121F`**: a violet-black. It's the proof strand, the text and the stamp edge on buttons.
- **Trail Blaze `#FF6A2B`**: the one warm voice. It's used for the trail, primary actions, the "you are here" node and what's new. Never decoration.
- **Night Survey `#0F0E17`**: the dark theme, a topographic map read by headlamp. Blaze lifts to `#FF7A3D`.
- **One family, not a rainbow.** The palette is **blaze orange (the voice) + survey ink and field paper (the neutrals) + a gold accent** (analogous to blaze, used for winners and for "in progress"), plus the **extended palette** below: coral, plum, plum night and lagoon, each with one job. Errors alone use a warm red. There are no greens. Rough proportions: **60** paper/ink neutrals · **20** blaze · **10** gold + coral · **7** plums · **3** lagoon.
- **Status is weight, not hue.** The strongest proof, *on-chain*, is the **solid ink strand** filled in, with a blaze knot inside (cream fill in the dark theme). *Verified* is a quieter warm-gray outline. *Pending* is amber with moving dashes. *Failed* is red with broken dashes. A status therefore reads from its fill weight, edge pattern and glyph, never from color alone.

Each status also has its **own shape and glyph**, so color is never the only signal (WCAG 1.4.1):

| State | Light fill / ink / soft | Dark fill / ink | Edge | Glyph | EN / ES label |
|---|---|---|---|---|---|
| **Verified** (signed) | `#6B5F4E` / `#3D3428` / `#EEE6D6` | `#D8CDB9` / `#EADFCB` | solid outline | check | Verified / Verificado |
| **On-chain** (anchored) | `#14121F` fill, cream text, blaze knot | `#F5F0E6` fill, ink text, blaze knot | **solid fill** (double line on large banners) | knot | On-chain / En Stellar |
| **Pending** (weaving) | `#B87500` / `#8A5600` / `#FBEBC8` | `#F2B84B` / `#F7CB73` | marching dashes | spinner | Anchoring… / Anclando… |
| **Failed** (snag) | `#E0244F` / `#B0163B` / `#FDE2E8` | `#FF5C7F` / `#FF8BA3` | broken dashes | ! | Didn't anchor / No se ancló |

**Supporting tints (added in the "less loaded" pass).** They are calm backgrounds so the one blaze voice doesn't have to shout. Neither one is a new hue family:

| Token | Light | Dark | What it is | Use it for | Never |
|---|---|---|---|---|---|
| `--blaze-wash` | `#FFF3EA` | `#2A1E24` | Blaze diluted almost to paper | The Home spotlight (the one next step) and `.list-row--spot` | Text, status, large page areas |
| `--dusk` | `#5B5A8A` | `#9C9BD0` | A lifted tint of the violet survey ink, low chroma, split-complement to blaze | The "?" ring and info icons | Status, buttons, links |
| `--dusk-ink` | `#3F3D66` | `#C7C5EE` | Readable dusk | "What's this?" text and `.note--info` text | |
| `--dusk-soft` | `#ECEAF4` | `#2C2A3E` | Dusk background | The help explanation and `.note--info` | |

**Extended palette (v2).** Four tones that give each kind of mark and each happy moment a colour, without taking the voice from blaze. Tokens in `tokens.css` (light, both dark blocks and the light island): `--coral*`, `--plum*`, `--plum-night` (+ `--on-plum-night`, `--plum-night-muted`), `--lagoon*` (+ `--on-lagoon`, `--lagoon-inverse` for the dot on ink/cream toasts), and the kind map `--mark-attended|won|staff|speaker|perk` (each with `-ink` and `-soft`).

| Token | Light fill / ink / soft | Dark fill / ink / soft | Role | Never |
|---|---|---|---|---|
| `--coral` | `#FF8E7E` / `#9E3B2E` / `#FFE6E0` | `#FF9A8C` / `#FFB3A8` / coral 14% | **Perks and social wins**: unlocked-perk icon and chip, the perk spotlight on Home, the claim code stub, requirement met. Always a **fill with ink text** (and an ink edge on small fills). | Errors, text on paper, buttons |
| `--plum` | `#7A2E5E` / `#7A2E5E` / `#F4E3EC` | `#D88BBA` / `#E7A9CE` / plum 14% | **The Staff mark** (organized): kind dot, kind tag, pass band, filter swatch, helix node | Anything that isn't Staff |
| `--plum-night` | `#4A1C3A`, paper text | `#62264D` (lifted so it separates from the slate `#25272B`/`#313439`), paper text | **A few celebration surfaces only**: the public-profile credential band, the genome tile, the on-Stellar coin in the profile helix (with a ring, see §7.5), the win band on a pass. Ink stays the base everywhere else. | Body surfaces, controls, the on-chain pill |
| `--lagoon` | `#2A7486` / `#1E5F6B` / `#DDEFF0` | `#6CC3CF` / `#8FD3DC` / lagoon 14% | **Confirmation only**: "it worked" (saved, copied, wallet linked, key created, perk claimed, toasts) and "live / connected" (live dot) | A mark kind, large backgrounds, decoration, verified/pending/failed states |

Mark kinds: **Attended = blaze** (tint dot), **Won = gold** (solid), **Staff = plum** (solid), **Speaker = dusk** (outlined tint, dotted pass band). Each kind keeps its own icon (pin, trophy, badge, mic) and fill shape, so they stay apart without colour. Speaker takes **dusk** rather than coral (coral is perks, so a perk and a talk would read alike) or lagoon (lagoon means "it worked"): dusk is the existing cool, low-chroma tint, distinct from plum by hue and from blaze/gold by temperature. Dusk still means help when it is the "?" ring.

**Lagoon rule.** Lagoon says one thing: *that went through*. Use it on success toasts (`.gm-toast--ok`, a check in a lagoon dot, now the default tone), `.gm-banner--ok`, `is-copied` buttons, the claimed-perk chip, the fresh-key panel and the live dot. Verified (warm gray), pending (amber) and failed (red) keep their colours and shapes.

**Coral vs. error red.** Coral (`#FF8E7E`) and snag (`#E0244F`) are ΔE76 36 apart (≈20 under deuteranopia). Coral is always a solid fill with ink text and a perk/gift/sparkle icon; errors keep the "!" glyph and the dashed edge, so they never depend on hue.

So the family stays **blaze (voice) + ink/paper (neutrals) + gold (wins and in-progress) + red (errors only)**, with the extended tones as accents. Dusk is ink with the lights turned up, and the wash is blaze at whisper volume. Each screen should still read as about 70% neutrals, with a single blaze focal point.

**Palette rules**
1. **One dominant color per screen: blaze.** There is one blaze fill per view: the primary button, or the spotlight icon plus its button. Unlocked-perk icons and the active nav item are small exceptions that mark "this is yours / you are here".
2. **No new hues beyond the extended palette.** Need a new background? Use `--surface-2`, `--blaze-wash`, `--dusk-soft`, or the soft tint of the role you are showing. No greens. Lagoon only for confirmations.
3. **Status is weight and shape, not hue** (table below). Help is dusk, never a status color.
4. **Gold means a win or "anchoring…"**, and nothing else.
5. **Red (`--snag*`) means errors and destructive actions only.**

**How much black (balance pass).** Ink is a neutral for text and edges, not a surface. A screen should not read as "a lot of black":
1. **No ink or `--surface-inverse` slabs for content.** Code, keys, JSON and commands sit on **sunken paper** (`--surface-2`) with `--text`, a `--line` edge and the light syntax set below, in both themes (`.gm-code`, `.console`). A dark surface is allowed only when it is the **single focal object** of the screen and is meant to be shown to someone else, like the check-in code. A celebration moment uses `--plum-night`, never ink.
2. **Never two dark blocks next to each other.** If a page needs several code samples, they go behind tabs in one console (see `COMPONENTS.md`, Console).
3. **Hierarchy by weight and tone, not by more ink.** Titles in `--text`, body and definitions in `--text-2`, captions and helper lines in `--text-3`. Lists of definitions or facts are rows with dashed rules, not a grid of bordered cards.
4. **Many repeated marks are outlined, not filled.** A table with a tick per row uses the soft tick (`--anchored-soft` fill, solid `--anchored` edge); dashed edges still mean waiting or missing.
5. **Secondary buttons are soft everywhere** (`gm-btn--soft`), also on public pages: a stamped ink edge beside the stamped primary doubles the black.
6. In the dark theme, `--surface-2` is a *deeper* well (`#1E2023`): use it for small wells (code, inputs, tab tracks), never for half a page (the auth illustration sits on the page instead).

**Code syntax (light, both themes):** command `--blaze-ink` 600 · keys `--plum-ink` · strings `--text` · numbers and URLs `--dusk-ink` · punctuation `--text-2` · comments and line numbers `--text-3` italic. Contrast is in the table below.

Winners use **gold** (`--gold` `#F2B84B` fill with ink text, `--gold-soft` for the pass band), so a win is never confused with the on-chain proof.

Token names: `--signed*`, `--anchored*` (plus `--on-anchored`, the text on the solid fill), `--weaving*`, `--snag*` (each with `-ink` and `-soft`), and `--gold`, `--gold-soft`. Surfaces: `--bg`, `--surface`, `--surface-2`, `--surface-inverse`; text: `--text`, `--text-2`, `--text-3`; lines: `--line`, `--line-strong`, `--contour`.

### Theme resolution
`:root` is light. `prefers-color-scheme: dark` switches to dark unless `<html data-theme="light">`. `[data-theme="dark"]` always means dark, and `[data-theme="light"]` always means light. Both also work on any element, so a page can hold light and dark "islands".

### Contrast (computed with `contrast.cjs`, WCAG 2.x relative luminance)
| Pair | Colors | Ratio | Level |
|---|---|---|---|
| Light: text / bg | #14121F on #F5F0E6 | 16.27:1 | AAA |
| text / surface | #14121F on #FFFDF8 | 18.18:1 | AAA |
| text-2 / bg | #46424F on #F5F0E6 | 8.59:1 | AAA |
| text-3 (muted) / bg | #6A6575 on #F5F0E6 | 4.96:1 | AA |
| text-3 / surface-2 (worst case) | #6A6575 on #EDE6D8 | 4.53:1 | AA |
| blaze-ink (links, emphasis) / bg | #AE3A0A on #F5F0E6 | 5.42:1 | AA |
| ink label on blaze button | #14121F on #FF6A2B | 6.47:1 | AA |
| blaze-ink on blaze-soft | #AE3A0A on #FFE2D3 | 5.01:1 | AA |
| input border (line-strong) / surface | #8A7E69 on #FFFDF8 | 3.92:1 | UI ≥ 3:1 |
| verified pill text | #3D3428 on #EEE6D6 | 9.84:1 | AAA |
| on-chain pill text (cream on ink) | #F5F0E6 on #14121F | 16.27:1 | AAA |
| blaze knot in on-chain pill | #14121F on #FF6A2B | 6.47:1 | AA |
| pending pill text | #8A5600 on #FBEBC8 | 5.22:1 | AA |
| pending dashes / bg | #B87500 on #F5F0E6 | 3.31:1 | UI ≥ 3:1 |
| winner tag (ink on gold) | #14121F on #F2B84B | 10.33:1 | AAA |
| failed pill text | #B0163B on #FDE2E8 | 5.69:1 | AA |
| focus ring / bg | #14121F on #F5F0E6 | 16.27:1 | AAA |
| Dark: text / bg | #F5F0E6 on #0F0E17 | 16.88:1 | AAA |
| text-2 / bg | #CBC5D6 on #0F0E17 | 11.41:1 | AAA |
| text-3 / surface | #9C96AC on #1A1826 | 6.13:1 | AA |
| blaze-ink / surface | #FF9A6A on #1A1826 | 8.38:1 | AAA |
| ink label on blaze button | #14121F on #FF7A3D | 7.13:1 | AAA |
| input border / surface | #6A6480 on #1A1826 | 3.12:1 | UI ≥ 3:1 |
| verified pill (soft composited) | #EADFCB on #312E38 | 10.08:1 | AAA |
| on-chain pill (ink on cream) | #14121F on #F5F0E6 | 16.27:1 | AAA |
| pending pill | #F7CB73 on #382E2B | 8.62:1 | AAA |
| failed pill | #FF8BA3 on #3A2232 | 6.51:1 | AA |
| focus ring / bg | #F5F0E6 on #0F0E17 | 16.88:1 | AAA |
| Code (light): text / surface-2 | #14121F on #EDE6D8 | 14.89:1 | AAA |
| code key plum-ink / surface-2 | #7A2E5E on #EDE6D8 | 7.11:1 | AAA |
| code number, URL dusk-ink / surface-2 | #3F3D66 on #EDE6D8 | 8.17:1 | AAA |
| code command blaze-ink / surface-2 | #AE3A0A on #EDE6D8 | 4.96:1 | AA |
| code comment, line no. text-3 / surface-2 | #6A6575 on #EDE6D8 | 4.53:1 | AA |
| Code (dark): text / surface-2 | #F5F0E6 on #1E2023 | 14.38:1 | AAA |
| code key plum-ink / surface-2 | #E7A9CE on #1E2023 | 8.53:1 | AAA |
| code number dusk-ink / surface-2 | #C7C5EE on #1E2023 | 9.84:1 | AAA |
| code command blaze-ink / surface-2 | #FF9A6A on #1E2023 | 7.84:1 | AAA |
| code comment, line no. text-3 / surface-2 | #AEB1B8 on #1E2023 | 7.61:1 | AAA |
| Soft tick: ink check / anchored-soft (light) | #14121F on #EDE6D8 | 14.89:1 | AAA |
| soft tick: cream check / anchored-soft on sheet (dark) | #F5F0E6 on #45474A | 8.21:1 | AAA |
| Flow caption text-3 / surface (light, dark) | #6A6575 on #FFFDF8 · #AEB1B8 on #313439 | 5.54 · 5.82:1 | AA |
| Agent tile dusk-ink / dusk-soft (light, dark) | #3F3D66 on #ECEAF4 · #C7C5EE on #36374A | 8.52 · 7.02:1 | AAA |
| Step 1 blaze-ink / blaze-soft (dark, on bg) | #FF9A6A on #44332E | 5.73:1 | AA |
| Light: dusk-ink / dusk-soft (help text) | #3F3D66 on #ECEAF4 | 8.52:1 | AAA |
| dusk-ink / surface | #3F3D66 on #FFFDF8 | 9.98:1 | AAA |
| dusk (icon, "?" ring) / surface | #5B5A8A on #FFFDF8 | 6.31:1 | AA |
| dusk / bg | #5B5A8A on #F5F0E6 | 5.65:1 | AA |
| dusk / dusk-soft | #5B5A8A on #ECEAF4 | 5.39:1 | AA |
| text / blaze-wash (spotlight) | #14121F on #FFF3EA | 16.95:1 | AAA |
| text-3 / blaze-wash | #6A6575 on #FFF3EA | 5.16:1 | AA |
| blaze-ink (spotlight kicker) / blaze-wash | #AE3A0A on #FFF3EA | 5.65:1 | AA |
| Extended (light): ink on coral | #14121F on #FF8E7E | 8.29:1 | AAA |
| coral-ink / coral-soft | #9E3B2E on #FFE6E0 | 5.66:1 | AA |
| paper on plum (staff fill) | #F5F0E6 on #7A2E5E | 7.77:1 | AAA |
| plum-ink / plum-soft | #7A2E5E on #F4E3EC | 7.16:1 | AAA |
| paper / plum night | #F5F0E6 on #4A1C3A | 12.18:1 | AAA |
| muted band text / plum night | #E9B9D3 on #4A1C3A | 8.13:1 | AAA |
| gold / plum night (win band) | #F2B84B on #4A1C3A | 7.73:1 | AAA |
| lagoon-ink / lagoon-soft | #1E5F6B on #DDEFF0 | 6.09:1 | AA |
| lagoon border / surface | #2A7486 on #FFFDF8 | 5.24:1 | UI ≥ 3:1 |
| toast check: ink on lagoon-inverse | #14121F on #6CC3CF | 9.11:1 | AAA |
| speaker: dusk-ink / dusk-soft | #3F3D66 on #ECEAF4 | 8.52:1 | AAA |
| Extended (dark, slate surface #313439): ink on coral | #14121F on #FF9A8C | 9.03:1 | AAA |
| coral-ink / coral-soft | #FFB3A8 on #4E4245 | 5.60:1 | AA |
| ink on plum | #14121F on #D88BBA | 7.33:1 | AAA |
| plum-ink / plum-soft | #E7A9CE on #48404B | 5.20:1 | AA |
| paper / plum night | #F5F0E6 on #62264D | 9.71:1 | AAA |
| gold / plum night | #F2B84B on #62264D | 6.16:1 | AA |
| lagoon-ink / lagoon-soft | #8FD3DC on #39484E | 5.66:1 | AA |
| toast check: cream on lagoon-inverse | #F5F0E6 on #2A7486 | 4.69:1 | AA |
| Dark: dusk-ink / dusk-soft | #C7C5EE on #2C2A3E | 8.39:1 | AAA |
| dusk-ink / surface | #C7C5EE on #1A1826 | 10.52:1 | AAA |
| dusk / surface | #9C9BD0 on #1A1826 | 6.66:1 | AA |
| text / blaze-wash | #F5F0E6 on #2A1E24 | 14.12:1 | AAA |
| text-3 / blaze-wash | #9C96AC on #2A1E24 | 5.63:1 | AA |
| blaze-ink / blaze-wash | #FF9A6A on #2A1E24 | 7.70:1 | AAA |

**Known limit:** raw blaze `#FF6A2B` on paper is **2.52:1**. That's why blaze is **never used for text in light mode** (use `--blaze-ink`) and why every blaze fill that carries meaning has an ink edge: primary buttons have an ink border, the "you" node has an ink ring, and the won tag uses ink text.

---

## 4. Typography

```css
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&family=Martian+Mono:wght@400;500;600&display=swap');
```

| Role | Font | Why |
|---|---|---|
| Display, headings | **Bricolage Grotesque** 700–800, optical sizing on, tracking −0.035em | Warm and a little irregular (ink-trap character), with a human feel. Big and tight, it gives the brand its loud, proud voice. Full Latin set for Spanish. |
| Body, UI | **Instrument Sans** 400–650 | Calm, very legible at 15–16 px, friendly without being cute. |
| Map voice: labels, coordinates, addresses, status pills | **Martian Mono** 400–600, uppercase, +0.08em | The cartographic layer: coordinates, scale bars, wallet keys. Wide and technical, but used in small doses. |

Scale (mobile → desktop, fluid `clamp`): micro 11 · xs 13 · sm 15 · base 16 · md 18 · lg 20→24 · xl 24→32 · 2xl 30→46 · 3xl 38→68 · display 46→100. Body line-height 1.55; display 0.95.

**Type budget per screen: 7 sizes or fewer.** In the app, the usual set is:

| Role | Size |
|---|---|
| Micro mono label | 11 |
| Meta and small text | 13 (`--fs-xs`) |
| Buttons and secondary text | 15 (`--fs-sm`) |
| Body and row titles | 16 (`--fs-base`) |
| Section and block titles | 18 (`--fs-md`) |
| Sheet, spotlight and ceremony titles | 20→24 (`--fs-lg`) |
| Page title | 30→34 in the app; 46 on the public profile name |

Don't introduce in-between sizes. Counts are checked with a script; see `IA.md`.

Every record shows map coordinates in mono (`−33.4489, −70.6693 · SANTIAGO · #0042`). It's a small, repeatable signature that makes a Genomap screen recognizable without the logo.

---

## 5. Layout and grid (mobile-first)

- **Base viewport is 390 px.** Gutter is 16 px (`--gutter`), 32 px from 768 px up, and 48 px from 1280 px up. Container max width is 72rem.
- One column on phones. Two-column card grids from 768 px; three-column screen galleries and side navigation from 1024 px.
- **Spacing:** 4 px base (`--sp-1` … `--sp-24`) for spacing *inside* components.
- **Layout rhythm tokens** for spacing *between* things (added in the UX pass, because ad-hoc 12 px gaps everywhere made screens cramped):

  | Token | Value | Use |
  |---|---|---|
  | `--space-section` | 40 → 64 px (fluid) | Between page sections (header ↔ form ↔ list) |
  | `--space-block` | 24 → 32 px (fluid) | Between cards or blocks inside a section |
  | `--space-item` | 16 px | Between items in a list (records, events) |
  | `--space-tight` | 8 px | Kicker ↔ heading, label ↔ value |
  | `--card-pad` | 20 → 28 px (fluid) | Padding inside every `.gm-card` |
  | `--content-narrow` | 40rem | Forms, settings, single-task views |

  Rule of thumb: an element never touches its neighbor. If two things are related, use `--space-tight` or the `--sp-*` scale; if they're separate jobs, put `--space-section` between them.
- **One job per view, one primary action per view.** Secondary work lives in sheets, sub-pages, steps and disclosures (see `IA.md` and `COMPONENTS.md`).
- **Radii:** buttons and inputs 14 px, cards 22 px, sheets and phones 32 px, pills fully round. Corners are soft, but buttons keep a hard **stamp** edge.
- **Elevation:** cards sit on paper with a hairline and a soft warm shadow. **Primary buttons are stamped:** a 3 px hard ink offset that collapses when pressed, as if the button were pressed into the page. In the app every other button is **soft** (no stamp), so the one stamped button is the obvious next step.
- **Texture:** `.gm-topo` adds faint topographic contours (CSS mask tinted by `--contour`) to heroes and special surfaces only, never behind dense text.
- Touch targets are at least 44 px (buttons 48 px, small buttons 36 px with spacing, chips 36 px).
- **App rhythm.** In the signed-in app, blocks on a page are separated by `--flow-gap` (28 → 40 px, defined in `flow.css`). Rows are at least `--row-h` (64 px) tall. Sub-pages use `view--narrow` (42rem). Phones have a fixed tab bar (`--tabbar-h` 64 px); toasts and the footer clear it.

---

## 6. Components

Moved to **`COMPONENTS.md`**. That file covers the `gm-*` classes from `components.css` and the app patterns (Sheet, Confirm, Stepper, ListGroup/ListRow, SectionCard, Spotlight, Facts, Help, Disclosure, toasts, MarkRow/MarkSheet, the soft vs. primary button rule).

---

## 7. Signature moments

1. **Hero: the trail becomes a genome.** A single blaze path draws across a topographic map (JS-generated contours). At about a fifth of the way along it splits into two strands. Amplitude grows, base-pair rungs appear, and each event node lands on a strand crossing with a map label ("Hack Pacífico · Santiago · won"). It ends on a ringed "You, today" node with a slow ripple. On desktop the trail runs along the bottom and climbs the right edge, away from the headline. On mobile it switchbacks up the screen like a mountain trail. Reduced motion shows the finished trail with no animation.
2. **A mark lights up.** When a record is anchored, its node pops in with a spring scale (`gm-ignite`), sends out three ripple rings (`gm-ripple`), the card gets a blaze glow, and an ink toast says *New mark on your trail · Anchored on Stellar just now*.
3. **Wallet-link ceremony.** It slows down on purpose. Two strands (you, wallet) draw toward each other and tie into a node inside a slowly turning ink dashed ring. The heading is "This wallet becomes your anchor. For good." The full public key shows in mono, the user ticks two plain-language acknowledgements, then **presses and holds** for about 1.6 s to link (no single accidental click). Next comes a free Freighter signature to prove ownership, then a "linked" state. Reassurance is built in: "It's free and moves no money. Genomap will never ask for your secret phrase."
4. **Validator reveal.** The search bar is stamped like a button. The result card arrives with a single blaze scan line, then its rows rise in one by one: identity, bio, plain-language facts ("Won a hackathon · 1 month ago"), mini trail, and the double-edged "Matches the Stellar network" banner.
5. **Public profile as a credential** (`/v/:handle`, `web/src/pages/Validate.jsx`, `styles/profile.css`). An ID-style card: a plum-night band with "Builder trail · Stellar testnet", a **genome tile** (`GenomeAvatar` in `marks.jsx`: a plum-night tile whose knots take the colours of the kinds the builder holds, with blaze and cream strands whose angle, twists and contours come from an FNV hash of the wallet or handle, so it is unique and stable; the strands open up as marks pile up, and with no marks it is a dotted line to a hollow node), the name, handle, wallet with copy, and no seal by the name (the numbers already say it; the result of "Check against Stellar", match or mismatch, appears as the verdict in the action banner, next to its button). Four numbers (marks, wins in gold, on Stellar, organizers), then the **genome strip** (`GenomeStrip`): the whole trail as one horizontal helix, oldest left, one node per mark on a crossing, with year ticks and one quiet `--text-3` line ("On the trail since… · latest mark…"); no legend, since the trail filters below name the kinds. Nodes: gold = win, plum = Staff (plain dot), dusk = Speaker, outline = signed only, blaze ring = latest, and an attended mark on Stellar is a **plum-night coin**: `--plum-night` disc, fine cream edge (`--on-plum-night`) and an outer 1.5 px ring. The ring is what separates it from the Staff dot (`#7A2E5E` vs `#4A1C3A` are too close at 12 px); in dark the disc is ~1.1:1 on slate, so the ring takes `--plum-night-muted` (`#EDC6DB`, ~8:1 on `#313439`). Node radius shrinks with spacing so 13 marks still fit at 390. The one primary action, "Check against Stellar", sits on `--blaze-wash`. **Finish (v3):** the card reads as an anodized ID: the band is plum night brushed top to bottom with a 1 px highlight and a faint diagonal sheen, the tile has a soft corner reflection and a slow glint on card hover (only with `prefers-reduced-motion: no-preference` and hover pointers), and the shadow is layered with a plum tint (deeper in dark). CSS gradients only. **Rhythm (v3):** blocks sit `--space-section` apart, the card pads with `--pf-pad` (20 → 40 px), timeline rows are 76 px with `--sp-4` between them and years `--sp-10` apart, the aside cards pad `--sp-8`, and "How to verify" is one plain sentence plus a "Show the 3 steps" disclosure. Below, a single helix spine runs through the trail grouped by year; each row opens in place (who signed, date, proof, transaction, the Stellar check result) and can open the full pass sheet. An aside lists who signed and "How to verify". The tile uses `--plum-night` (lifted in dark) and the raw `--gm-*` strands. The tab title and meta description carry the builder's name; real Open Graph previews need the server to render meta tags (see §11).
6. **The mark as a sealed ticket** (`Pass`, `Stamp`, `Barcode` and `MarkSheet` in `web/src/marks.jsx`; `.admit*`, `.stamp--*` and `.mark-sheet*` in `styles/flow.css`). Tapping a mark anywhere (public profile, Home, My trail, organizer views with `showPerson`/`action`) opens one ticket that fills the sheet's width, like an "admit one" stub that was stamped at the door.
   - **Paper, always.** The ticket is a light island (`data-theme="light"`) in both themes: a warm paper piece (`#FBF5E9`) on the sheet, with a hairline and soft drop-shadow (deeper in dark). The die-cut notches are real holes (CSS `mask`), so the sheet shows through in either theme. A dotted perforation separates the body from the stub.
   - **Kind band** on top, with a 4 px edge in the kind colour: Attended `--mark-attended-soft`/blaze, Won `--plum-night` with gold contour lines and gold label, Staff `--mark-staff-soft`/plum, Speaker `--mark-speaker-soft`/dusk with dots. The kind label is mono and has its icon. The issuer, "GENOMAP", is on the right.
   - **Body.** The event in display type, then receipt rows in mono labels with dotted leaders: date, who signed, and the builder when `showPerson` is set. Long values wrap under their label.
   - **Stub.** The proof serial (`#` plus the first 8 hex of the commitment, mono), the short Stellar transaction or "Not on Stellar yet", and a barcode drawn from the commitment. The barcode is deterministic (same proof, same bars), uses no library, and is decorative.
   - **The stamp** straddles the perforation at the bottom right. It is an SVG rubber stamp: a double ring, the state on the top arc, and the network (or the event date) on the bottom arc. The rotation comes from the commitment's hash. A quiet `feTurbulence` ink texture is applied, and browsers without the filter show clean ink. `mix-blend-mode: multiply`. The ink is the trust state, never the kind:
     - **On Stellar:** solid plum-night, Stellar logo, "ANCHORED ON STELLAR · TESTNET".
     - **Signed only:** warm grey `--signed`, check, "SIGNED · GENOMAP".
     - **Anchoring:** dashed amber `--weaving-ink`, faint logo.
     - **Didn't anchor:** dashed `--snag-ink`, "!".

     The stamp is `aria-hidden`; the state is also a visually hidden "Status" row in the ticket. With `prefers-reduced-motion: no-preference` it is "stamped" once on open: it scales from 1.5 and rotates into place in 520 ms, after a 240 ms delay.
   - **Less text, nothing lost.** Under the ticket: "View on Stellar" (soft, with the Stellar logo) and the caller's `action`. Then two disclosures:
     - **"What does this stamp mean?"** holds the state's sentence and the glossary "What's this?". It opens by default when the mark is anchoring or failed, and holds the needs-wallet note.
     - **"Full proof"** holds the full commitment, the full transaction hash and "Copy proof".

     The sheet title is just "Mark", with the event name for screen readers, so the event title is not printed twice.

---

## 8. Screen-by-screen spec

Every screen is mocked in `preview.html` (390 px phones; organizer dashboard and API page at desktop width). EN/ES text for each is in the file under `data-es`.

### App structure (built app, `web/src`)
The signed-in app's map, routes, flows and per-screen budgets are in **`IA.md`**. In short:

| Role | Tabs |
|---|---|
| Builder | Home · Trail · Code · Perks · Account |
| Organizer | Check-in · Events · Perks · Trail · Account |
| Moderator | Requests · Perks · Account |

Account is a hub with sub-pages; setup is a 3-step route. Details, sharing, verification, reviews and guides open in sheets.

- The event "open in check-in" is remembered between Events and Check-in (`localStorage: gm-event`).
- Below 52rem the header nav folds into a **Menu**, so Validate, For recruiters and Glossary stay reachable on phones. Below 64rem the app nav becomes a bottom tab bar.

The table below is the **original brand-era mock spec** in `preview.html`. The built app follows `IA.md` where they differ.

| Screen | Layout | Key microcopy (EN / ES) |
|---|---|---|
| **Landing** | Topo background, mono eyebrow, display headline with blaze-ink emphasis, lede, primary and secondary CTA, animated trail, legend pills. On mobile, three mini steps follow (show up → signs → grows). | "Your path is your proof." / "Tu camino es tu prueba." · "Start your trail, it's free" / "Empieza tu rastro, es gratis" · "Recruiting? Validate someone" / "¿Reclutas? Valida a alguien" |
| **Onboarding** *(added)* | Three swipeable cards with a small trail illustration each, a progress pill, and Skip. Card 2 explains what a mark is. | "A mark = one event someone vouched for." / "Una huella = un evento que alguien confirmó." |
| **Sign up** | Stepper 1/3, name, username with live availability, email, optional bio, Continue. | "Every trail starts with a name." / "Cada rastro empieza con un nombre." · "Free forever for learners." / "Gratis para siempre para quienes aprenden." |
| **Wallet ceremony** | Stepper 2/3, knot animation, heading, full address card, two checkboxes, press-and-hold button, reassurance line. | "This wallet becomes your anchor. For good." / "Esta wallet será tu ancla. Para siempre." · "Press and hold to link" / "Mantén presionado para unir" |
| **Learner dashboard / trail** | Greeting count ("7 marks. 1 new."), Enter code and Share, vertical helix trail of record cards, newest lit, toast. | "Enter code" / "Ingresar código" · "New mark on your trail" / "Nueva huella en tu rastro" |
| **Public validator** | Stamped search (username or G-address), reveal card with identity, bio, facts, mini trail, chain banner. | "Who do you want to validate?" / "¿A quién quieres validar?" |
| **Verify on-chain** *(added)* | Table comparing each mark in Genomap vs Stellar (match ✓, anchoring dashed, mismatch row in snag with reason), summary banner, Check again, View transaction. | "What Genomap says vs. what Stellar says." / "Lo que dice Genomap vs. lo que dice Stellar." · "Stellar wins." / "Stellar manda." |
| **Public profile** | Identity, locked anchor wallet (truncated), KPIs (marks / won / cities), tabs (Trail / Map / Bio), trail, Re-check button. | "Re-check against Stellar" / "Volver a verificar en Stellar" |
| **Settings & privacy** *(added)* | Switches for public profile, full address, findable by wallet; per-mark visibility; permanent wallet note. | "You choose what people see." / "Tú decides qué se ve." · "Hidden on your profile. Still exists on Stellar." / "Oculta en tu perfil. Sigue existiendo en Stellar." |
| **Organizer request** | Promise (human review, 2–3 days), org, link, event type, past-event story, Send. | "Sign the marks of your community." / "Firma las huellas de tu comunidad." |
| **Organizer dashboard** | Side nav; event title; KPIs (issued, on-chain, snagged); ink check-in panel with big mono code, countdown and QR; issued list with live status and Retry on failures. | "Put it on screen. Each attendee scans or types it to receive their mark." / "Muéstralo en pantalla. Cada asistente lo escanea o lo escribe para recibir su huella." |
| **Moderator queue** | Count headline, chips (New / On a call / Done), expanded request with "Verified on a call (outside the app)" checkbox and Approve / Ask for more / Decline, then a list. | "3 organizers waiting." / "3 organizadores esperan." |
| **Glossary** | Term, mono translation tag, one-sentence plain definition, dashed dividers. The same text feeds the inline tooltips. | "Odd words, explained in human." / "Palabras raras, explicadas en humano." |
| **Empty and error** | Empty trail, DB-vs-chain mismatch, pending anchor, validator no match. | See the microcopy table in section 1. |
| **Recruiter and agent API** *(added; rebuilt in the balance pass)* | One message and one primary action, next to the **flow** emblem (your code or agent → Genomap → Stellar: three stations joined by a short helix, Stellar as a plum-night coin). Then "Try it": one light **console** with tabs Request · Response · MCP, line numbers, copy and a one-line note. Then "Get started" in 3 numbered steps. | "Validate 1 builder or 10,000. From your code or your agent." / "Valida a 1 o a 10.000 builders. Desde tu código o tu agente." |
| **404** *(added)* | The trail stops at a hollow node, "Edge of the map", with links back. | "This path doesn't lead anywhere. Yet." / "Este camino aún no lleva a ningún lado." |

### Screens added beyond the brief, and why
- **Onboarding.** Beginners need the "mark = vouched event" idea before they're asked for a permanent wallet.
- **Verify on-chain compare.** "Re-verify DB vs chain" needs a result screen. Mismatch is the scariest state, so it gets a careful design: a reason per row, and "Stellar wins".
- **Settings & privacy.** Permanent wallets need a counterweight: users can hide marks and truncate their address. This also defines what the API may return.
- **Recruiter and agent API.** The B2B revenue page. It shows that agents get the same trust language as people (`status: anchored`, `tx`).
- **404.** Uses the same trail metaphor, so even dead ends feel on-brand.
- **Speaker role** (`.gm-role--speaker`), added next to attended / won / staff.

---

## 9. Motion principles

1. **Draw, don't fade.** Paths reveal along their length (`gm-draw`, the JS frame loop). Things arrive the way a pen moves.
2. **Weave easing** `cubic-bezier(.65,0,.35,1)` for strands, **out** `cubic-bezier(.16,1,.3,1)` for arrivals, **spring** only for small nodes.
3. **Celebrate only real proof.** Ignite and ripple play when a mark is anchored or the wallet is tied, never on page load of old data.
4. **Pending moves, failed stands still.** Marching dashes and a spinner mean "working". Failed is static, with a broken edge.
5. **Durations:** 120 ms press · 220 ms toggle · 380 ms card · 700 ms node · 1.4 s ceremony beat · 3.2–4.6 s hero draw (once; Replay is opt-in).
6. **Sheets arrive, they don't pop.** On phones a bottom sheet rises 24 px; the drawer slides 32 px in from the right; dialogs lift 8 px and scale from .98. The scrim fades in over 220 ms. All of these are off under reduced motion.
7. **Reduced motion:** tokens drop to 0 ms. A global rule in `components.css` collapses animations to their end state. The hero renders its finished trail; pending pills stop marching (the dashed edge still marks the state).

---

## 10. Accessibility checklist

- [x] Text contrast at least AA in both themes (table above). UI boundaries at least 3:1.
- [x] Status never relies on color alone: edge pattern, glyph and text label.
- [x] Visible 3 px focus ring (`--focus`) on every interactive element; inputs add an ink border.
- [x] Touch targets at least 44 px (36 px small buttons only in dense desktop rows).
- [x] Glossary tooltips open on keyboard focus, not just hover; terms are `<button>`s.
- [x] Press-and-hold works with Space or Enter; the label always says what holding does.
- [x] `prefers-reduced-motion` respected; animated SVGs are `aria-hidden` and the meaning is repeated in text.
- [x] Language switch sets `<html lang>`; Spanish auto-selected for `es-*` browsers.
- [x] Toasts use `role="status"`, failure banners use `role="alert"`; the compare table uses table roles.
- [x] Modals and drawers: focus trap, Escape, scroll lock, focus return, inert background (scripted check in every sheet).
- [x] One "What's this?" per technical term, opened on click, not hover.
- [ ] To do in the app: live-region announcement when a mark anchors; screen-reader labels for the QR; a real screen-reader pass (VoiceOver, NVDA); 200 % zoom pass.

---

## 11. What is described but not yet built

**Built since this list was first written** (in the app, not in `preview.html`):
- the organizer create-event form (a dialog)
- sign-in
- desktop layouts for builder screens
- a confirm dialog for destructive actions
- loading skeletons in context
- the "Check on Stellar" result

**Still open:**
- **Map tab** on the public profile (marks plotted by coordinates).
- **Wallet ceremony failure states**, seen live: signature rejected, wallet already linked, Freighter not installed. The copy exists, but they have not been checked against a real wallet.
- **Full-screen check-in display mode,** team management and bulk issue.
- **Moderator "decline" and "ask for more".** The API only supports approve.
- **Account recovery story.** The wallet can't change, but email access can be recovered.
- **Offline banner** and rate-limit states.
- **OG / share image** for public profiles, and email templates. The client sets the tab title and description, but link previews need the server to inject `og:*` tags into `index.html` for `/v/:handle`.
- **Live-region announcements** and a full screen-reader pass (see the checklist).
