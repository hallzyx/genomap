# Genomap personas

Twelve personas, three per role. Each one has a walkthrough of the **pre-redesign** UI (commit `fca5a5e`), done in a real browser against seeded demo data at 390 px and 1440 px, light and dark. The friction points feed into `AUDIT.md`, and the fixes are planned in `REDESIGN.md`.

Roles in the product: **Builder** (`learner` in the API), **Organizer** (a builder approved by a moderator), **Moderator**, **Recruiter** (a builder with the `recruiter` flag, who mostly works through AI agents). Visitors use the public validator without an account.

---

## Builders

### B1 · Valeria Soto, 24, Lima: "the collector"
- **Context:** Full-stack dev and Soroban hobbyist. Goes to 1–2 events a month, has won one hackathon. Wants a job at a Stellar ecosystem company.
- **Goals:** Show proof of her track record in one link and know every mark is really on Stellar.
- **Frustrations:** LinkedIn "certificates" that anybody can fake, PDFs that get lost, having to explain what she did at each event.
- **Device/usage:** Phone at events (shows her code), laptop at home (curates and shares her profile). Opens the app after each event.
- **Jobs:** Show the check-in code fast · see the new mark land · share the public link · check against Stellar · find perks she has unlocked.
- **Walkthrough friction:** `/app` jumps straight into a long list of identical text boxes with no summary (how many wins? how many on-chain?). She can't filter by kind. A mark looks like a form field, not something to be proud of. The share link is hidden in Account. The "My code" tab holds the one thing she needs at the door, but it's the second tab and on mobile it looks like any other tab.

### B2 · Diego Paredes, 19, Quito: "the first-timer"
- **Context:** First-year CS student who just joined after his first meetup. Has never used a crypto wallet.
- **Goals:** Get his first mark without breaking anything.
- **Frustrations:** Jargon ("anchor", "Soroban"), irreversible steps he doesn't understand, forms that fail without saying why.
- **Device/usage:** Mid-range Android only, often on spotty conference Wi-Fi.
- **Jobs:** Pick a username · understand what a wallet is · link a wallet safely · show his code.
- **Walkthrough friction:** The setup stepper is readable but the headline above it ("Your trail starts with one event.") competes with it. There's no sense of overall progress (3 steps, what comes after). The username field gives no preview of the public URL he's claiming. On 360 px the stepper labels nearly collide.

### B3 · Sofía Herrera, 29, Buenos Aires: "the speaker"
- **Context:** Senior dev and community speaker. Already well known, so she cares less about collecting and more about the perks and her public image.
- **Goals:** A polished public profile she can put on her talk slides. Redeem perks from organizers.
- **Frustrations:** Tools that look amateur. Having to sign in to see what she's eligible for.
- **Device/usage:** Desktop most of the time; shares links in DMs and slides.
- **Jobs:** Curate visibility (privacy switch) · share the profile · claim perks and copy the code.
- **Walkthrough friction:** The public profile is a narrow card plus the same plain list, so it doesn't look premium. There was **no perks UI at all**, even though the API existed. The privacy switch label changes meaning with its state ("Only you can see your trail.") instead of naming the setting.

## Organizers

### O1 · Mateo Rojas, 31, Lima: "the door person"
- **Context:** Runs Stellar LATAM events of 100–300 people. Checks people in at the door with a laptop or phone, under pressure, with a queue.
- **Goals:** Sign a mark in under 5 seconds per person, with no mistakes.
- **Frustrations:** Small targets, extra confirmations, losing the selected event, bad light for QR.
- **Device/usage:** Phone in hand at the door; laptop on a table for "Anchor all".
- **Jobs:** Open the event · scan the QR · pick the kind · sign · see the confirmation · anchor waiting marks.
- **Walkthrough friction:** Check-in is good (dark ink panel, big button), but "Scan their QR" is a small secondary button even though scanning is the fastest path. Success disappears after 8 s and only names the person. The signed list repeats the full record card per person, which is heavy at 200 attendees. There's no per-event count at a glance in the event selector.

### O2 · Inés Quispe, 27, Cusco: "the community builder"
- **Context:** Runs small Soroban bootcamps (20–40 people), some online. Wants to reward repeat attendees.
- **Goals:** Create events, tell in-person from online, set up perks for loyal builders.
- **Frustrations:** Tools built for big conferences, unclear rules, no idea who claimed what.
- **Device/usage:** Laptop, planning between events.
- **Jobs:** Create events (with format) · see marks per event · compose a perk with rules · see claimers and their codes.
- **Walkthrough friction:** No event format field, no perks UI. The events page has KPIs but they don't link to anything, and the "Open in check-in" state is shown as a mono label that reads like a status.

### O3 · Carlos Mendes, 38, São Paulo: "the sponsor rep"
- **Context:** DevRel at an ecosystem company that sponsors hackathons. Signs "winner" and "speaker" marks and offers perks (mentoring, tickets).
- **Goals:** Offer valuable perks to proven builders and limit spots.
- **Frustrations:** Unlimited redemptions, perks gamed by drive-by attendees.
- **Device/usage:** Laptop, occasionally phone at demo days.
- **Jobs:** Rules like "at least 1 win, on-chain only" · a spot limit · archive a finished perk.
- **Walkthrough friction:** The same as O2. He also needs to see remaining spots and archive perks, which had no UI.

## Moderators

### M1 · Ana Torres, 35: "the trust lead"
- **Context:** Genomap staff. Reviews organizer requests every morning and verifies them outside the app (call, website, socials).
- **Goals:** Clear the queue with confidence and an audit trail in her head.
- **Frustrations:** Missing context (link, note), approving by accident.
- **Device/usage:** Desktop, a 15-minute daily routine.
- **Jobs:** Read a request · open the link · tick "verified outside the app" · approve.
- **Walkthrough friction:** Each request is a big card with equal-weight text. There's no summary (how many are waiting, and since when). The empty state is fine. The role pill uses the green "on-chain" style, which confuses trust semantics with roles.

### M2 · Joaquín Ruiz, 42: "the part-time volunteer"
- **Context:** Community volunteer who moderates on his phone, between other work.
- **Goals:** Approve one or two requests quickly from a phone.
- **Frustrations:** Long pages and tiny links.
- **Device/usage:** Phone only.
- **Jobs:** Scan the queue · approve · come back later.
- **Walkthrough friction:** Works on mobile, but the request link and email are small inline links. The approve button is full width but there's no visual separation between requests.

### M3 · Priya Nair, 33: "the policy keeper"
- **Context:** Ecosystem governance person who also polices perks for scams or misleading offers.
- **Goals:** See every active perk and archive bad ones.
- **Frustrations:** No overview, no way to act.
- **Device/usage:** Desktop.
- **Jobs:** List perks across organizers · archive.
- **Walkthrough friction:** Moderators had no perks view at all.

## Recruiters

### R1 · Rita Almeida, 34, Lisbon / remote: "the agent-first recruiter"
- **Context:** Technical recruiter at a wallet startup. Lives in Claude and wants an agent to shortlist Soroban builders.
- **Goals:** Connect Genomap to Claude in two minutes and get verified shortlists.
- **Frustrations:** Opaque setup docs, keys shown in a wall of text, not knowing which client to pick.
- **Device/usage:** Desktop, with Claude Web open all day.
- **Jobs:** Turn on recruiter access · pick her client (Claude Web / Claude Code / Codex) · copy the URL or command · test it.
- **Walkthrough friction:** The AgentCard stacks all three clients as raw `<pre>` blocks with ghost "Copy" links. There are no steps and no tabs. The key status line is a dense mono string. It doesn't feel like a product worth paying for.

### R2 · Daniel Kim, 41: "the hiring manager"
- **Context:** Engineering manager who receives a candidate's Genomap link in an application.
- **Goals:** Decide in 30 seconds whether the trail is real and relevant.
- **Frustrations:** Having to understand blockchain. Marketing fluff.
- **Device/usage:** Desktop, from an email or ATS link. No account.
- **Jobs:** Open the public profile · read the summary · run "Check against Stellar" · scan the marks.
- **Walkthrough friction:** The profile header packs identity, wallet, facts and the verify button into a narrow column. The verify result appears *inside* the header card and pushes the trail down. There are no stats (wins, events, on-chain). Every mark looks the same, so wins don't stand out.

### R3 · Lucía Benítez, 26: "the hackathon judge"
- **Context:** Judges hackathons and checks whether a team member's claimed experience is real.
- **Goals:** Look up by username or wallet from her phone during judging.
- **Frustrations:** Slow pages, unclear "not found" vs "private".
- **Device/usage:** Phone.
- **Jobs:** Search · read the verdict · share the link with co-judges.
- **Walkthrough friction:** The search works. The not-found state is clear. The result's share action is a small ghost button at the very bottom of a long page.

---

## Round 2 ("less loaded"): where each persona now lands

The walkthrough notes above describe the MVP. This table records only what changed for the personas the information-architecture pass affected. See `IA.md` for the full map.

| Persona | Before | Now |
|---|---|---|
| B1 Valeria | Home stacked stats, next steps, 3 passes, a perks teaser and a code card | Home is one spotlight ("You unlocked a perk" → the perk sheet) plus the latest mark. The trail is compact rows, and each pass opens in a sheet. |
| B2 Diego | Setup was mixed into Home, and the stepper labels collided at 360 | `/app/setup` is its own 3-step route with a URL preview. The stepper labels sit under the knots. |
| B3 Sofía | Privacy was buried in a long Settings page | Account → Public profile holds a single switch named for the setting. Share is also one tap from Trail. |
| O1 Mateo | The event selector, KPIs and the full signed list sat around the form | Check-in is titled by the event and has one primary action (Sign mark). "Just signed" shows the last 5 (3 on phones); "See all" opens the event page. |
| O2 Inés | The perk builder, own perks and claims were all on one page | Perks list → "Offer a perk" (3 steps). Claims and archive are in the perk sheet. |
| M1 / M2 | Every request was expanded, each with its own Approve | A queue of rows → "Start reviewing" → a sheet with an "I verified outside the app" checkbox → Approve, then it opens the next request. M2 can do this one-handed on a phone. |
| R1 Rita | Three raw config blocks for the agent clients | Account → Connect an AI agent → pick an app → a 3-step guide sheet. The personal key sits behind "Personal key". |
| R2 / R3 | Verify results pushed the trail down; share was at the bottom of a long page | The profile hero has a single "Check against Stellar" action, which turns into the verdict, and "Share this profile" is in the hero. The table opens in a sheet. |
