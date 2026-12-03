# Heuristic and visual audit (pre-redesign, commit `fca5a5e`)

Method: I ran the real app against an in-memory database seeded with nine builders, two approved organizers, two pending requests, seven events, 14 marks and five perks. I took screenshots of every route for each role at 390 px and 1440 px, light and dark, and read the code. Severity uses Nielsen's scale: 0 = not a problem, 1 = cosmetic, 2 = minor, 3 = major, 4 = catastrophe. Each finding is fixed in the redesign unless marked *(kept)*.

## Nielsen's 10 heuristics

| # | Heuristic | Finding | Screen / file | Sev |
|---|---|---|---|---|
| 1 | Visibility of system status | A builder's home shows no summary of their trail: no count of wins, on-chain marks or events. The verify result replaces the header button with no timestamp, and its state is lost on navigation. | `Home.jsx` TrailView | 2 |
| 1 | | Loading states are plain "Loading…" text in the app and the OAuth screen. Only the profile has a skeleton. | `Home.jsx`, `Agents.jsx` | 2 |
| 1 | | The check-in success banner auto-hides after 8 s with nothing left behind except the list. At the door this is acceptable *(kept, but the list now highlights the fresh mark)*. | `Organizer.jsx` | 1 |
| 2 | Match with the real world | Marks render as form-like text boxes. Nothing reads as a credential or a "stamp" you collect, despite the brand's passport/stamp metaphor. | `marks.jsx` MarkCard | 3 |
| 2 | | Role pill for organizer and moderator reuses the green **on-chain** trust pill, which mixes the trust vocabulary with roles. | `Home.jsx` app-bar | 2 |
| 3 | User control and freedom | Irreversible steps are well protected (press-and-hold, two acknowledgements) *(kept)*. Perks needed an "archive" with confirmation. | `Ceremony.jsx`, perks | 0 |
| 4 | Consistency and standards | Three header patterns (`ViewHeader`, `OrgHeader`, inline header in Moderator/Glossary), four empty-state SVGs copy-pasted, two avatar treatments, and `Toast` closes with a "✕" glyph while everything else uses the sprite. | pages/* | 2 |
| 4 | | Dates show as both `2026-11-20` and `Nov 20, 2026` on the same card. Addresses are sometimes full, sometimes short, with no copy affordance. | `marks.jsx`, `Validate.jsx` | 2 |
| 5 | Error prevention | The username field doesn't preview the permanent public URL before claiming. The event selector doesn't show the per-event count, so it's easy to sign at the wrong event. | `Home.jsx`, `Organizer.jsx` | 2 |
| 5 | | Perk error codes (`not_eligible`, `already_claimed`, `perk_full`, `perk_missing`) were not in the errors map, so they would show the generic message. | `copy.js` | 3 |
| 6 | Recognition rather than recall | The check-in code (the one thing a builder needs at an event) lives in the second tab with no prominent entry on home. Navigation is text-only, with no icons. | `Home.jsx` | 2 |
| 7 | Flexibility and efficiency | No filtering of a trail by kind. Organizers can't filter signed marks. The QR scanner, the fastest path at the door, is a small secondary button. | `marks.jsx`, `Organizer.jsx` | 2 |
| 8 | Aesthetic and minimalist design | The public profile crams identity, wallet, facts, mini trail and verification into one narrow card, then repeats the long list. Every record has equal weight, so wins don't stand out. | `Validate.jsx` | 3 |
| 9 | Help users recover from errors | Errors follow the calm three-part voice *(kept)*. The `ErrorNote` glyph uses inline styles and its contrast in dark mode is fine. | `ui.jsx` | 1 |
| 10 | Help and documentation | The glossary and tooltips are good *(kept)*. Agent setup (recruiters) is a wall of `<pre>` blocks with no steps and no per-client choice. | `Agents.jsx` AgentCard | 3 |
| — | Missing feature | **Perks**: the API exists, but there was no UI for builders, organizers or moderators. Events had no format field. | — | 4 |

## Visual audit

- **Shell.** The signed-in area is a role pill plus an underline tab row under the marketing header. Nothing tells you that you're "inside the product": no persistent identity, no icons, no bottom bar on phones. **Fix:** an app shell (sidebar ≥ 64rem, bottom tab bar on phones) with an identity block, a role badge and icons.
- **Hierarchy.** View titles are 46 px display text for operational screens ("Give a mark"), which is louder than the data. **Fix:** a compact page header (kicker + 30–36 px title + lead + actions) and display sizes only on the landing and profile hero.
- **Density.** Record cards spend about 190 px of height on five short lines. The organizer list repeats the full card per attendee. **Fix:** a pass card for builders and the public, and compact rows for organizers.
- **Alignment.** The trail list is capped at 52rem inside a 72rem container, which leaves a large dead right column on desktop. **Fix:** a grid of passes, or a timeline beside a sticky summary column.
- **Spacing.** `--space-section` (64 px) between every header and list makes screens feel empty and long. **Fix:** 32–40 px between sections inside the app shell, with 64 px kept for marketing pages.
- **Brand details.** Strong on the landing (topo, stamp buttons, helix), almost absent in the app. **Fix:** reuse the topo texture on hero surfaces (profile header, pass card face), the perforated stamp edge on passes, and mono "coordinates" for dates and proofs.

### The chip-colour question (owner concern)

The trust vocabulary used four saturated hues: **electric blue** `#2F5BFF` (verified), **mint** `#0E9F6E` (on-chain), **violet** (pending) and **red** (failed), next to a warm orange brand on cream paper.

**Verdict: retune and partially unify.**
1. **Verified → ink.** Electric blue was the real clash. It's cold, fully saturated and nearly complementary to blaze, and since *every* mark starts verified, it was the most common colour on the screen. The brand story already says *the ink strand is the proof*. So verified now uses the ink family (`#4A4560` fill / `#2E2A40` text / `#E9E4EC` soft in light; `#CFC8E0` / `#E4DEF0` in dark). That makes the baseline state calm, and colour now marks the *upgrade* to on-chain.
2. **On-chain stays green, but deeper and warmer** ("pine" `#0F8A63` / ink `#0A5C43` / soft `#DCEDE2`; dark `#34C994` / `#6ADDB5`). Green is the one universal "checked" signal, and it's the strongest proof, so it earns the only cool accent. Pine sits better on cream than mint did.
3. **Pending violet** is slightly softened (`#7652E0` / `#5531C2` / `#ECE6FA`). **Failed red** is unchanged.
4. **Shape and glyph remain the primary signal:** verified = solid edge + check, on-chain = double edge + knot, pending = marching dashes + spinner, failed = dashed edge + "!". Roles (organizer, moderator) no longer borrow trust pills. They have their own neutral role badge.
5. Kinds of mark (attended / won / staff / speaker) get **icons** (pin, trophy, badge, mic), and only *won* uses blaze. Speaker no longer borrows the verified blue.

Contrast (WCAG 2.x, computed with the same formula as `contrast.cjs`):

| Pair | Ratio | Level |
|---|---|---|
| Light verified ink on soft (#2E2A40 / #E9E4EC) | 11.03 | AAA |
| Light verified fill on surface | 8.94 | AAA |
| Light on-chain ink on soft (#0A5C43 / #DCEDE2) | 6.57 | AA |
| Light on-chain fill on surface / bg | 4.27 / 3.82 | UI ≥ 3:1 |
| Light pending ink on soft | 6.63 | AA |
| Dark verified ink on soft (composited) | 10.22 | AAA |
| Dark on-chain ink on soft (composited) | 8.37 | AAA |
| Dark on-chain fill on surface | 8.26 | AAA |
| Unlocked perk: blaze-ink on blaze-soft (light) | 5.01 | AA (unchanged brand pair) |

---

## Update: one-family palette (supersedes the chip verdict above)

The first retune kept green/violet/ink as separate status hues. In review that read as "which is the main color?" next to the orange brand. The palette is now **blaze orange + ink/paper neutrals + gold**, with red only for errors (see `DESIGN.md` §3). On-chain became the solid ink pill with a blaze knot, verified a warm-gray outline, pending amber, winners gold. Contrast for every new pair is recorded in `DESIGN.md`.
