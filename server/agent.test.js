import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import test from "node:test";
import { createPilot } from "./app.js";
import { bootstrapModerator } from "./auth.js";

async function setup(context) {
  let pilot;
  const server = createServer((req, res) => pilot.app(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  context.after(async () => { await new Promise((resolve) => server.close(resolve)); pilot?.db.close(); });
  pilot = await createPilot({ databasePath: ":memory:", origin, mcpUrl: "https://mcp.example.test/mcp" });
  // Sign-in and sign-up are rate limited over HTTP, so accounts are created through the auth API.
  const browser = (initialCookie = "") => {
    let cookie = initialCookie;
    return async (path, { body, bearer, form } = {}) => {
      const headers = { origin };
      if (cookie) headers.cookie = cookie;
      if (bearer) headers.authorization = `Bearer ${bearer}`;
      let payload;
      if (form) { headers["content-type"] = "application/x-www-form-urlencoded"; payload = new URLSearchParams(form).toString(); }
      else if (body !== undefined) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
      const response = await fetch(origin + path, { method: payload === undefined ? "GET" : "POST", headers, body: payload });
      const set = response.headers.getSetCookie();
      if (set.length) cookie = set.map((value) => value.split(";")[0]).join("; ");
      return { status: response.status, body: await response.json().catch(() => null) };
    };
  };
  const cookieOf = (response) => response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const signUp = async (name) => {
    const response = await pilot.auth.api.signUpEmail({
      body: { name, email: `${randomBytes(6).toString("hex")}@example.test`, password: randomBytes(16).toString("base64url") },
      headers: new Headers({ origin }), asResponse: true,
    });
    assert.ok(response.ok);
    return browser(cookieOf(response));
  };
  const signIn = async (email, password) => browser(cookieOf(await pilot.auth.api.signInEmail({
    body: { email, password }, headers: new Headers({ origin }), asResponse: true,
  })));
  return { pilot, browser, signUp, signIn, origin };
}

test("keys, role scopes and OAuth for agents", async (context) => {
  const { pilot, browser, signUp, signIn, origin } = await setup(context);
  const anon = browser();
  const builder = await signUp("Builder One");
  const recruiter = await signUp("Rita Recruiter");
  const organizer = await signUp("Olga Organizer");
  const other = await signUp("Otto Other");

  // A plain builder has no agent access until they turn on the recruiter option.
  assert.equal((await builder("/api/me/agent")).body.role, null);
  assert.equal((await builder("/api/me/agent/key", { body: {} })).status, 403);
  assert.equal((await anon("/api/agent/whoami")).status, 401);
  assert.equal((await anon("/api/agent/whoami", { bearer: "gmk_nope" })).status, 401);

  // Moderator and approved organizers.
  await bootstrapModerator(pilot, "mod@example.test", "a-long-moderator-password");
  const moderator = await signIn("mod@example.test", "a-long-moderator-password");
  for (const [who, name] of [[organizer, "Olga Community"], [other, "Otto Community"]]) {
    await who("/api/organizer/request", { body: { name } });
  }
  for (const request of (await moderator("/api/moderation")).body.requests) await moderator(`/api/moderation/${request.id}/approve`, { body: {} });
  const mine = (await organizer("/api/events", { body: { title: "Olga Workshop", eventDate: "2026-11-18" } })).body.event
    ?? (await organizer("/api/events")).body.events[0];
  const theirs = (await other("/api/events", { body: { title: "Otto Meetup", eventDate: "2026-11-19" } })).body.event
    ?? (await other("/api/events")).body.events[0];

  // Keys: shown once, one per account, rotation kills the old one.
  const first = (await organizer("/api/me/agent/key", { body: {} })).body.key;
  assert.match(first, /^gmk_/);
  assert.equal((await organizer("/api/me/agent")).body.key.hint, first.slice(-4));
  assert.ok(!JSON.stringify((await organizer("/api/me/agent")).body).includes(first));
  const key = (await organizer("/api/me/agent/key", { body: {} })).body.key;
  assert.notEqual(key, first);
  assert.equal((await anon("/api/agent/whoami", { bearer: first })).status, 401);
  assert.equal((await anon("/api/agent/whoami", { bearer: key })).body.role, "organizer");

  // Organizer: only their own events.
  const events = (await anon("/api/agent/events", { bearer: key })).body.events;
  assert.deepEqual(events.map((e) => e.title), ["Olga Workshop"]);
  assert.equal((await anon(`/api/agent/events/${mine.id}/marks`, { bearer: key })).status, 200);
  assert.equal((await anon(`/api/agent/events/${theirs.id}/marks`, { bearer: key })).status, 404);
  for (const path of ["/api/agent/search", "/api/agent/organizers", "/api/agent/stats"]) {
    assert.equal((await anon(path, { bearer: key })).status, 403, path);
  }

  // Recruiter: public builders only; never events, organizers or stats.
  assert.equal((await recruiter("/api/profile/recruiter", { body: { enabled: true } })).body.profile.recruiter, true);
  const recruiterKey = (await recruiter("/api/me/agent/key", { body: {} })).body.key;
  assert.equal((await anon("/api/agent/search?q=builder", { bearer: recruiterKey })).body.builders.length, 0, "private profiles stay hidden");
  await builder("/api/profile/share", { body: { enabled: true } });
  await builder("/api/profile/username", { body: { username: "builder_one" } });
  const found = (await anon("/api/agent/search?q=builder", { bearer: recruiterKey })).body.builders;
  assert.deepEqual(found.map((b) => b.username), ["builder_one"]);
  assert.ok(!JSON.stringify(found).includes("@example.test"));
  for (const path of ["/api/agent/events", "/api/agent/organizers", "/api/agent/stats"]) {
    assert.equal((await anon(path, { bearer: recruiterKey })).status, 403, path);
  }

  // Moderator: everything, including other people's events.
  const modKey = (await moderator("/api/me/agent/key", { body: {} })).body.key;
  assert.equal((await anon("/api/agent/events", { bearer: modKey })).body.events.length, 2);
  assert.equal((await anon(`/api/agent/events/${theirs.id}/marks`, { bearer: modKey })).status, 200);
  assert.equal((await anon("/api/agent/stats", { bearer: modKey })).body.stats.organizers, 2);
  assert.equal((await anon("/api/agent/organizers", { bearer: modKey })).body.organizers.length, 2);

  // OAuth: register, consent, PKCE exchange, refresh rotation.
  const metadata = (await anon("/.well-known/oauth-authorization-server")).body;
  assert.equal(metadata.token_endpoint, `${origin}/oauth/token`);
  for (const path of ["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"]) {
    const resource = (await anon(path)).body;
    assert.equal(resource.resource, "https://mcp.example.test/mcp");
    assert.deepEqual(resource.authorization_servers, [origin]);
  }
  assert.equal((await anon("/oauth/register", { body: { client_name: "Evil", redirect_uris: ["http://evil.test/cb"] } })).status, 400);
  const redirect = "https://claude.ai/api/mcp/auth_callback";
  const client = (await anon("/oauth/register", { body: { client_name: "Claude", redirect_uris: [redirect] } })).body.client_id;
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const ask = { client_id: client, redirect_uri: redirect, state: "xyz", code_challenge: challenge, approve: true };
  assert.equal((await anon("/api/oauth/approve", { body: ask })).status, 401, "consent needs a signed-in account");
  assert.equal((await builder("/api/oauth/approve", { body: ask })).status, 403, "a plain builder cannot connect an agent");
  assert.equal((await organizer("/api/oauth/approve", { body: { ...ask, redirect_uri: "https://evil.test/cb" } })).status, 400);
  const denied = new URL((await organizer("/api/oauth/approve", { body: { ...ask, approve: false } })).body.redirect);
  assert.equal(denied.searchParams.get("error"), "access_denied");
  const approved = new URL((await organizer("/api/oauth/approve", { body: ask })).body.redirect);
  assert.equal(approved.searchParams.get("state"), "xyz");
  const code = approved.searchParams.get("code");
  const exchange = { grant_type: "authorization_code", code, client_id: client, redirect_uri: redirect };
  assert.equal((await anon("/oauth/token", { form: { ...exchange, code_verifier: randomBytes(48).toString("base64url") } })).status, 400, "wrong verifier");
  assert.equal((await anon("/oauth/token", { form: { ...exchange, code_verifier: verifier } })).status, 400, "a code works once, even after a failure");
  const code2 = new URL((await organizer("/api/oauth/approve", { body: ask })).body.redirect).searchParams.get("code");
  const tokens = (await anon("/oauth/token", { form: { ...exchange, code: code2, code_verifier: verifier } })).body;
  assert.match(tokens.access_token, /^gmo_/);
  assert.equal((await anon("/api/agent/whoami", { bearer: tokens.access_token })).body.role, "organizer");
  const renewed = (await anon("/oauth/token", { form: { grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: client } })).body;
  assert.match(renewed.access_token, /^gmo_/);
  assert.equal((await anon("/oauth/token", { form: { grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: client } })).status, 400, "refresh tokens rotate");

  // Revoking signs out keys and connected apps together.
  await organizer("/api/me/agent/revoke", { body: {} });
  assert.equal((await anon("/api/agent/whoami", { bearer: key })).status, 401);
  assert.equal((await anon("/api/agent/whoami", { bearer: renewed.access_token })).status, 401);
});

test("the validator needs an agent key or the website's own visit", async (context) => {
  const { browser, signUp, pilot } = await setup(context);
  const anon = browser();
  const recruiter = await signUp("Rita Recruiter");
  const builder = await signUp("Plain Builder");
  await recruiter("/api/profile/recruiter", { body: { enabled: true } });
  const key = (await recruiter("/api/me/agent/key", { body: {} })).body.key;
  const path = "/api/validate/nobody";

  // A bare request (curl, a script) is refused, and so is a made-up cookie.
  assert.equal((await anon(path)).status, 401);
  assert.equal((await anon(path)).body.error.code, "key_required");
  assert.equal((await anon("/api/validate/nobody/verify")).status, 401);
  const forged = browser(`gm_v=${Date.now() + 60_000}.forged`);
  assert.equal((await forged(path)).status, 401);

  // Keys: invalid, wrong role, then a recruiter key reaches the lookup (404 = "no such public profile").
  assert.equal((await anon(path, { bearer: "gmk_nope" })).status, 401);
  const builderKey = (await builder("/api/me/agent/key", { body: {} }));
  assert.equal(builderKey.status, 403, "a plain builder cannot create a key");
  assert.equal((await anon(path, { bearer: key })).status, 404);
  assert.equal((await anon("/api/validate/nobody/verify", { bearer: key })).status, 404);

  // Visiting the app gives a browser the cookie, and only that browser.
  const visitor = browser();
  await visitor("/");
  assert.equal((await visitor(path)).status, 404);
  assert.equal((await anon(path)).status, 401, "another client without the cookie is still refused");
  assert.ok(pilot);
});
