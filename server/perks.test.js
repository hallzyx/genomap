import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import test from "node:test";
import { createPilot } from "./app.js";
import { bootstrapModerator } from "./auth.js";

test("perks: rules count only matching marks, one claim each, limits and ownership", async (context) => {
  let pilot;
  const server = createServer((req, res) => pilot.app(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  context.after(async () => { await new Promise((resolve) => server.close(resolve)); pilot?.db.close(); });
  pilot = await createPilot({ databasePath: ":memory:", origin });
  const browser = (cookie = "") => async (path, body) => {
    const response = await fetch(origin + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { origin, ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  const account = async (name) => {
    const response = await pilot.auth.api.signUpEmail({
      body: { name, email: `${randomBytes(6).toString("hex")}@example.test`, password: randomBytes(16).toString("base64url") },
      headers: new Headers({ origin }), asResponse: true,
    });
    return browser(response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; "));
  };
  const ana = await account("Ana");
  const ben = await account("Ben");
  const org = await account("Org");
  const rival = await account("Rival");
  await bootstrapModerator(pilot, "m@example.test", "a-long-moderator-password");
  for (const [who, name] of [[org, "Org"], [rival, "Rival"]]) await who("/api/organizer/request", { name });
  const signIn = await pilot.auth.api.signInEmail({ body: { email: "m@example.test", password: "a-long-moderator-password" }, headers: new Headers({ origin }), asResponse: true });
  const mod = browser(signIn.headers.getSetCookie().map((value) => value.split(";")[0]).join("; "));
  for (const request of (await mod("/api/moderation")).body.requests) await mod(`/api/moderation/${request.id}/approve`, {});

  assert.equal((await ana("/api/perks", { title: "x", description: "y", rules: [{ count: 1 }] })).status, 403, "only organizers create perks");
  const room = async (title, format) => (await org("/api/events", { title, eventDate: "2026-11-18", format })).body.event;
  assert.equal((await org("/api/events", { title: "Bad", eventDate: "2026-11-18", format: "moon" })).status, 400);
  const e1 = await room("Lima", "in_person");
  const e2 = await room("Cusco", "in_person");
  const e3 = await room("Remote", "online");
  const code = async (who) => (await who("/api/me")).body.profile.code;
  const mark = (event, who, kind = "attendance") => code(who).then((c) => org(`/api/events/${event.id}/attendance`, { code: c, kind }));
  await mark(e1, ana); await mark(e2, ana); await mark(e3, ana); await mark(e1, ana, "winner");
  await mark(e3, ben);

  assert.equal((await org("/api/perks", { title: "Bad", description: "d", rules: [] })).status, 400);
  assert.equal((await org("/api/perks", { title: "Bad", description: "d", rules: [{ count: 0 }] })).status, 400);
  const perk = (await org("/api/perks", {
    title: "VIP lounge", description: "Free pass", limit: 1,
    rules: [{ count: 2, format: "in_person" }, { count: 1, kind: "winner" }],
  })).body.perk;
  assert.deepEqual(perk.progress.map((rule) => rule.have), [0, 0], "the organizer has none of their own marks");

  const seen = (await ana("/api/perks")).body.perks[0];
  assert.deepEqual(seen.progress.map((rule) => rule.have), [3, 1], "three in-person marks (the online one does not count) and one win");
  assert.equal(seen.eligible, true);
  const benView = (await ben("/api/perks")).body.perks[0];
  assert.deepEqual(benView.progress.map((rule) => rule.have), [0, 0]);
  assert.equal((await ben(`/api/perks/${perk.id}/claim`, {})).body.error.code, "not_eligible");

  const claimed = await ana(`/api/perks/${perk.id}/claim`, {});
  assert.equal(claimed.status, 201);
  assert.match(claimed.body.perk.claim.code, /^[0-9A-F]{10}$/);
  assert.equal((await ana(`/api/perks/${perk.id}/claim`, {})).body.error.code, "already_claimed");
  assert.equal(claimed.body.perk.remaining, 0);

  // The organizer sees who claimed; a rival cannot archive it, the owner can.
  assert.deepEqual((await org("/api/organizer/perks")).body.perks[0].claims.map((claim) => claim.name), ["Ana"]);
  assert.equal((await rival(`/api/perks/${perk.id}/archive`, {})).status, 404);
  assert.equal((await ana(`/api/perks/${perk.id}/archive`, {})).status, 403);
  assert.equal((await org(`/api/perks/${perk.id}/archive`, {})).status, 200);
  assert.equal((await ana("/api/perks")).body.perks.length, 0);
  assert.equal((await mod("/api/perks/not-an-id/claim", {})).status, 403);
});
