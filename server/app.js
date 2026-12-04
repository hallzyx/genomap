import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import express from "express";
import QRCode from "qrcode";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { Account, BASE_FEE, Keypair, Networks, Operation, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { openIdentity } from "./auth.js";
import { KIND_LIST, createStore, sha256Hex } from "./store.js";
import { allowedRedirect, createAgentAccess } from "./agent.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const EVENT_FORMATS = ["in_person", "online"];
const recordId = /^[0-9a-f-]{36}$/i;
const shareId = /^[A-Za-z0-9_-]{32}$/;
const queryText = /^[A-Za-z0-9_]{3,56}$/;

// SEP-53 message signing, as produced by wallets such as Freighter.
function validSignature(address, message, signature) {
  if (typeof signature !== "string") return false;
  const payload = createHash("sha256").update(Buffer.concat([
    Buffer.from("Stellar Signed Message:\n"), Buffer.from(message),
  ])).digest();
  try {
    return Keypair.fromPublicKey(address).verify(payload, Buffer.from(signature, "base64"));
  } catch {
    return false;
  }
}

// Wallets reached over WalletConnect (a QR scan) cannot sign free text, only transactions. So the
// proof is a throwaway transaction that carries the same message hash. It has sequence number 1 on
// an account we never look up, and nobody submits it, so it can never move money.
const proofNetworks = [Networks.PUBLIC, Networks.TESTNET];
function proofTransaction(address, message, passphrase) {
  const transaction = new TransactionBuilder(new Account(address, "0"), { fee: BASE_FEE, networkPassphrase: passphrase })
    .addOperation(Operation.manageData({ name: "genomap link", value: createHash("sha256").update(message).digest() }))
    .setTimeout(5 * 60)
    .build();
  return { xdr: transaction.toXDR(), hash: transaction.hash().toString("hex") };
}
function validTransactionProof(address, challenge, signedXdr) {
  if (typeof signedXdr !== "string" || signedXdr.length > 4096) return false;
  try {
    const transaction = TransactionBuilder.fromXDR(signedXdr, challenge.passphrase);
    if (transaction.hash().toString("hex") !== challenge.hash) return false;
    const key = Keypair.fromPublicKey(address);
    return transaction.signatures.some((entry) => key.verify(transaction.hash(), typeof entry.signature === "function" ? entry.signature() : entry.signature));
  } catch {
    return false;
  }
}

class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const refuse = (status, code, message) => { throw new HttpError(status, code, message); };

function requiredText(value, max, label) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text || text.length > max) refuse(400, "invalid_input", `Provide a valid ${label}.`);
  return text;
}

function dateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    refuse(400, "invalid_input", "Use YYYY-MM-DD for the event date.");
  }
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) {
    refuse(400, "invalid_input", "Provide a valid event date.");
  }
  return value;
}

export async function createPilot({ databasePath, origin, authSecret, chain = null, internalHost = null, walletConnectProjectId = null, mcpUrl = null }) {
  const { db, auth } = await openIdentity({ databasePath, origin, authSecret });
  const store = createStore(db);
  const agents = createAgentAccess(db);
  const app = express();
  const inFlight = new Map();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    // Accept only the configured host, including when accessed through a reverse proxy.
    const internalRead = internalHost && req.headers.host === internalHost &&
      req.method === "GET" && (req.path.startsWith("/api/validate/") || req.path.startsWith("/api/agent/") || req.path === "/api/health");
    if (req.headers.host !== new URL(origin).host && !internalRead) {
      return res.status(421).end();
    }
    res.set({
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    });
    next();
  });
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!["GET", "HEAD"].includes(req.method) && req.get("origin") !== origin) {
      return next(new HttpError(403, "origin_required", "Use GenoMap from the same origin."));
    }
    next();
  });
  const authHandler = toNodeHandler(auth);
  app.all("/api/auth/*splat", (req, res) => {
    req.headers["x-genomap-client-ip"] = req.socket.remoteAddress ?? "";
    return authHandler(req, res);
  });
  app.use("/api", express.json({ limit: "16kb" }));

  const signedIn = (role, action) => async (req, res) => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session?.user) refuse(401, "sign_in_required", "Sign in to continue.");
    const { id, name, email } = session.user;
    const profile = store.profile(id);
    if (role && profile.role !== role) refuse(403, "role_required", "You do not have permission for this action.");
    await action(req, res, { id, name, email }, profile);
  };

  // For the container healthcheck and uptime monitors. It says nothing about the data.
  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.get("/api/me", signedIn(null, (_req, res, user, profile) => {
    res.json({ user, profile, chainEnabled: Boolean(chain), chainNetwork: chain?.network ?? null, walletConnectProjectId, mcpUrl });
  }));
  app.get("/api/me/qr.svg", signedIn(null, async (_req, res, _user, profile) => {
    // The QR carries "@username" when the person has one; the bare code is the fallback until they pick a username.
    const svg = await QRCode.toString(profile.username ? `@${profile.username}` : profile.code, { type: "svg", margin: 2 });
    res.type("image/svg+xml").send(svg);
  }));

  // ---- Agents (MCP): personal keys and OAuth, read-only, scoped by role ----------------------
  // moderator: everything. recruiter: public builders. organizer: only their own events.
  const agentRole = (profile) => profile.role === "moderator" ? "moderator"
    : profile.role === "organizer" ? "organizer" : profile.recruiter ? "recruiter" : null;
  // A simple per-minute ceiling, shared by agents (per account) and website visitors (per address).
  const usage = new Map();
  const withinLimit = (key, max) => {
    const minute = Math.floor(Date.now() / 60_000);
    if (usage.size > 5000) for (const [stale, slot] of usage) if (slot.minute !== minute) usage.delete(stale);
    const slot = usage.get(key);
    const count = slot?.minute === minute ? slot.count + 1 : 1;
    usage.set(key, { minute, count });
    return count <= max;
  };
  const agentOnly = (roles, action) => async (req, res) => {
    const bearer = /^Bearer (\S+)$/.exec(req.get("authorization") ?? "")?.[1];
    const userId = agents.resolve(bearer);
    if (!userId) refuse(401, "invalid_token", "Use a valid Genomap key or reconnect the app.");
    const profile = store.profile(userId);
    const role = agentRole(profile);
    if (!role || (roles && !roles.includes(role))) refuse(403, "role_required", "This account's role cannot use this.");
    // A ceiling per account so a runaway agent cannot hammer the server.
    if (!withinLimit(userId, 120)) refuse(429, "rate_limited", "Too many requests. Wait a minute.");
    await action(req, res, { id: userId, role, profile });
  };
  app.get("/api/agent/whoami", agentOnly(null, (_req, res, who) => {
    res.json({ role: who.role, name: store.profile(who.id).organizerName ?? null });
  }));
  const limitOf = (value, fallback = 20) => Math.min(Math.max(Number.parseInt(value, 10) || fallback, 1), 50);
  app.get("/api/agent/search", agentOnly(["recruiter", "moderator"], (req, res) => {
    const text = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 60) : "";
    const kind = KIND_LIST.includes(req.query.kind) ? req.query.kind : null;
    res.json({ builders: store.searchPublic(text || null, kind, limitOf(req.query.limit)) });
  }));
  app.get("/api/agent/events", agentOnly(["organizer", "moderator"], (_req, res, who) => {
    res.json({ events: store.eventSummaries(who.role === "organizer" ? who.id : null) });
  }));
  app.get("/api/agent/events/:id/marks", agentOnly(["organizer", "moderator"], (req, res, who) => {
    const owner = recordId.test(req.params.id) ? store.eventOwner(req.params.id) : null;
    // An organizer asking for someone else's event gets the same answer as for a missing one.
    if (!owner || (who.role === "organizer" && owner !== who.id)) refuse(404, "event_missing", "No such event.");
    res.json({ marks: store.eventMarks(req.params.id) });
  }));
  app.get("/api/agent/organizers", agentOnly(["moderator"], (_req, res) => res.json({ organizers: store.organizers() })));
  app.get("/api/agent/stats", agentOnly(["moderator"], (_req, res) => res.json({ stats: store.stats() })));

  app.get("/api/me/agent", signedIn(null, (_req, res, user, profile) => {
    res.json({ role: agentRole(profile), recruiter: profile.recruiter, key: agents.keyInfo(user.id), mcpUrl });
  }));
  app.post("/api/me/agent/key", signedIn(null, (_req, res, user, profile) => {
    if (!agentRole(profile)) refuse(403, "role_required", "Turn on the recruiter option or become an organizer first.");
    res.json({ key: agents.rotateKey(user.id) });
  }));
  app.post("/api/me/agent/revoke", signedIn(null, (_req, res, user) => {
    agents.revokeAll(user.id);
    res.json({ ok: true });
  }));
  app.post("/api/profile/recruiter", signedIn(null, (req, res, user, profile) => {
    if (typeof req.body?.enabled !== "boolean") refuse(400, "invalid_input", "Specify whether the recruiter option is on.");
    if (profile.role === "moderator") refuse(403, "role_required", "Moderators already have full access.");
    if (!req.body.enabled && !agentRole({ ...profile, recruiter: false })) agents.revokeAll(user.id);
    res.json({ profile: store.setRecruiter(user.id, req.body.enabled) });
  }));

  // OAuth 2.1 for connectors (Claude on the web). The consent screen is the app's own page at
  // /oauth/authorize; these endpoints do the rest.
  const oauthError = (res, status, error, description) => res.status(status).set("Cache-Control", "no-store").json({ error, error_description: description });
  app.get("/.well-known/oauth-authorization-server", (_req, res) => res.json({
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    registration_endpoint: `${origin}/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: ["genomap.read"],
  }));
  // When the MCP lives on this same domain (path /mcp), connectors look for its sign-in details here.
  if (mcpUrl) {
    app.get(/^\/\.well-known\/oauth-protected-resource(?:\/.*)?$/, (_req, res) => res.json({
      resource: mcpUrl, authorization_servers: [origin], bearer_methods_supported: ["header"], scopes_supported: ["genomap.read"],
    }));
  }
  app.post("/oauth/register", express.json({ limit: "8kb" }), (req, res) => {
    const uris = Array.isArray(req.body?.redirect_uris) ? req.body.redirect_uris : [];
    if (!uris.length || uris.length > 10 || !uris.every(allowedRedirect)) {
      return oauthError(res, 400, "invalid_redirect_uri", "Use https redirect URIs (or http on localhost).");
    }
    const name = (typeof req.body?.client_name === "string" ? req.body.client_name.trim() : "").slice(0, 80) || "AI app";
    const id = agents.registerClient(name, uris);
    if (!id) return oauthError(res, 503, "temporarily_unavailable", "Registration is full.");
    res.status(201).json({
      client_id: id, client_name: name, redirect_uris: uris, token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"], response_types: ["code"],
    });
  });
  app.post("/oauth/token", express.urlencoded({ extended: false, limit: "8kb" }), express.json({ limit: "8kb" }), (req, res) => {
    const body = req.body ?? {};
    let tokens = null;
    if (body.grant_type === "authorization_code") {
      tokens = agents.exchangeCode({ code: body.code, clientId: body.client_id, redirectUri: body.redirect_uri, verifier: body.code_verifier });
    } else if (body.grant_type === "refresh_token") {
      tokens = agents.refresh({ token: body.refresh_token, clientId: body.client_id });
    } else return oauthError(res, 400, "unsupported_grant_type", "Use authorization_code or refresh_token.");
    if (!tokens) return oauthError(res, 400, "invalid_grant", "The code or token is invalid or expired.");
    res.set("Cache-Control", "no-store").json(tokens);
  });
  // The consent screen asks which app is connecting, then approves or refuses.
  const checkedClient = (clientId, redirectUri) => {
    const client = agents.client(clientId);
    if (!client || !client.redirectUris.includes(redirectUri)) refuse(400, "invalid_client", "This app is not registered.");
    return client;
  };
  app.get("/api/oauth/client", signedIn(null, (req, res, _user, profile) => {
    const client = checkedClient(req.query.client_id, req.query.redirect_uri);
    res.json({ name: client.name, role: agentRole(profile) });
  }));
  app.post("/api/oauth/approve", signedIn(null, (req, res, user, profile) => {
    const { client_id: clientId, redirect_uri: redirectUri, state, code_challenge: challenge, approve } = req.body ?? {};
    checkedClient(clientId, redirectUri);
    const target = new URL(redirectUri);
    if (typeof state === "string" && state.length <= 500) target.searchParams.set("state", state);
    if (approve !== true) {
      target.searchParams.set("error", "access_denied");
      return res.json({ redirect: target.toString() });
    }
    if (!agentRole(profile)) refuse(403, "role_required", "Turn on the recruiter option or become an organizer first.");
    if (typeof challenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) refuse(400, "invalid_input", "A PKCE S256 challenge is required.");
    target.searchParams.set("code", agents.makeCode({ clientId, userId: user.id, redirectUri, challenge }));
    res.json({ redirect: target.toString() });
  }));

  // ---- Perks: benefits an organizer offers to builders whose trail meets the rules -------------
  // Everything is computed from marks already in Genomap. Nothing here reads or writes the chain.
  function cleanRules(value) {
    if (!Array.isArray(value) || !value.length || value.length > 3) refuse(400, "invalid_input", "Add one to three requirements.");
    return value.map((rule) => {
      const count = Number(rule?.count);
      if (!Number.isInteger(count) || count < 1 || count > 100) refuse(400, "invalid_input", "Each requirement needs a count from 1 to 100.");
      if (rule.kind != null && !KIND_LIST.includes(rule.kind)) refuse(400, "invalid_kind", "Choose attendance, winner, staff or speaker.");
      if (rule.format != null && !EVENT_FORMATS.includes(rule.format)) refuse(400, "invalid_input", "Choose in person or online.");
      return { count, ...(rule.kind ? { kind: rule.kind } : {}), ...(rule.format ? { format: rule.format } : {}), ...(rule.onChain ? { onChain: true } : {}) };
    });
  }
  const progressFor = (userId, perk) => {
    const progress = perk.rules.map((rule) => ({ ...rule, have: store.ruleProgress(userId, rule) }));
    return { progress, eligible: progress.every((rule) => rule.have >= rule.count) };
  };
  const shownPerk = (perk, userId) => {
    const { ownerId, claimLimit, claimed, ...rest } = perk;
    const mine = store.perkClaim(perk.id, userId);
    return {
      ...rest, limit: claimLimit, remaining: claimLimit == null ? null : Math.max(claimLimit - claimed, 0),
      ...progressFor(userId, perk), claim: mine, mine: ownerId === userId,
    };
  };
  app.get("/api/perks", signedIn(null, (_req, res, user) => {
    res.json({ perks: store.perks().map((perk) => shownPerk(perk, user.id)) });
  }));
  app.post("/api/perks", signedIn("organizer", (req, res, user) => {
    const claimLimit = req.body?.limit == null || req.body.limit === "" ? null : Number(req.body.limit);
    if (claimLimit !== null && (!Number.isInteger(claimLimit) || claimLimit < 1 || claimLimit > 100000)) refuse(400, "invalid_input", "Use a whole number of spots.");
    const perk = store.createPerk(user.id, {
      title: requiredText(req.body?.title, 80, "perk title"), description: requiredText(req.body?.description, 400, "description"),
      rules: cleanRules(req.body?.rules), claimLimit,
    });
    res.status(201).json({ perk: shownPerk(store.perk(perk.id), user.id) });
  }));
  // The organizer's own view: their perks (archived too) and who claimed each.
  app.get("/api/organizer/perks", signedIn("organizer", (_req, res, user) => {
    res.json({ perks: store.perks({ ownerId: user.id, all: true }).map((perk) => ({
      ...shownPerk(perk, user.id), claims: store.perkClaims(perk.id),
    })) });
  }));
  app.post("/api/perks/:id/archive", signedIn(null, (req, res, user, profile) => {
    if (!["organizer", "moderator"].includes(profile.role)) refuse(403, "role_required", "You do not have permission for this action.");
    const done = recordId.test(req.params.id) && store.archivePerk(req.params.id, profile.role === "moderator" ? null : user.id);
    if (!done) refuse(404, "perk_missing", "No perk was found.");
    res.json({ ok: true });
  }));
  app.post("/api/perks/:id/claim", signedIn(null, (req, res, user, profile) => {
    if (profile.role === "moderator") refuse(403, "role_required", "Moderators cannot claim perks.");
    const perk = recordId.test(req.params.id) ? store.perks().find((item) => item.id === req.params.id) : null;
    if (!perk) refuse(404, "perk_missing", "No perk was found.");
    if (store.perkClaim(perk.id, user.id)) refuse(409, "already_claimed", "You already claimed this perk.");
    if (!progressFor(user.id, perk).eligible) refuse(403, "not_eligible", "Your trail doesn't meet the requirements yet.");
    if (perk.claimLimit != null && perk.claimed >= perk.claimLimit) refuse(409, "perk_full", "No spots are left.");
    if (!store.claimPerk(perk.id, user.id)) refuse(409, "already_claimed", "You already claimed this perk.");
    res.status(201).json({ perk: shownPerk(store.perk(perk.id), user.id) });
  }));

  app.post("/api/organizer/request", signedIn("learner", (req, res, user) => {
    const name = requiredText(req.body?.name, 100, "organizer name");
    const optional = (value, max) => (typeof value === "string" && value.trim() ? requiredText(value, max, "text") : null);
    const link = optional(req.body?.link, 200);
    const note = optional(req.body?.note, 1000);
    if (!store.requestOrganizer(user.id, name, link, note)) refuse(409, "not_requestable", "An organizer request already exists.");
    res.status(201).json({ profile: store.profile(user.id) });
  }));
  app.get("/api/moderation", signedIn("moderator", (_req, res) => {
    res.json({ requests: store.requests() });
  }));
  app.post("/api/moderation/:id/approve", signedIn("moderator", (req, res) => {
    if (!store.approve(req.params.id)) refuse(404, "request_missing", "No pending request was found.");
    res.json({ ok: true });
  }));

  app.get("/api/events", signedIn("organizer", (_req, res, user) => {
    res.json({ events: store.listEvents(user.id) });
  }));
  app.post("/api/events", signedIn("organizer", (req, res, user) => {
    const format = req.body?.format ?? null;
    if (format !== null && !EVENT_FORMATS.includes(format)) refuse(400, "invalid_input", "Choose in person or online.");
    const event = store.createEvent(user.id, requiredText(req.body?.title, 120, "event title"), dateOnly(req.body?.eventDate), format);
    res.status(201).json({ event });
  }));
  app.post("/api/events/:id/checkin", signedIn("organizer", (req, res, user) => {
    if (typeof req.body?.open !== "boolean") refuse(400, "invalid_input", "Say whether check-in is open.");
    if (!recordId.test(req.params.id) || !store.setCheckin(user.id, req.params.id, req.body.open)) refuse(404, "event_missing", "No event was found.");
    res.json({ event: store.ownedEvent(user.id, req.params.id) });
  }));
  app.post("/api/events/:id/attendance", signedIn("organizer", (req, res, user, profile) => {
    const event = recordId.test(req.params.id) && store.ownedEvent(user.id, req.params.id);
    if (!event) refuse(404, "event_missing", "No event was found.");
    if (!event.checkinOpen) refuse(409, "checkin_closed", "Check-in is closed for this event.");
    // Identify the person by username; the check-in code still works for people who have not picked one yet.
    let learner;
    if (typeof req.body?.username === "string" && req.body.username.trim()) {
      const username = req.body.username.trim().replace(/^@/, "").toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(username)) refuse(400, "invalid_username", "Use 3 to 24 letters, numbers or underscores.");
      learner = store.learnerForUsername(username);
    } else {
      const code = typeof req.body?.code === "string" ? req.body.code.trim().toUpperCase() : "";
      if (!/^[0-9A-F]{16}$/.test(code)) refuse(400, "invalid_code", "Provide a valid check-in code.");
      learner = store.learnerForCode(code);
    }
    if (!learner) refuse(404, "learner_missing", "No learner was found.");
    if (learner.id === user.id) refuse(400, "self_check_in", "You cannot confirm your own attendance.");
    const kind = req.body?.kind ?? "attendance";
    if (!KIND_LIST.includes(kind)) refuse(400, "invalid_kind", "Choose attendance, winner, staff or speaker.");
    const credential = store.issue(user.id, profile.organizerName, event, learner, kind);
    if (!credential) refuse(409, "already_checked_in", "Attendance was already recorded.");
    res.status(201).json({ credential });
  }));

  app.get("/api/credentials", signedIn(null, (_req, res, user, profile) => {
    res.json({ credentials: store.credentials(user.id, profile.role === "organizer") });
  }));
  app.post("/api/credentials/:id/anchor", signedIn("organizer", async (req, res, user, profile) => {
    const credential = recordId.test(req.params.id) && store.ownedCredential(user.id, req.params.id);
    if (!credential) refuse(404, "credential_missing", "No credential was found.");
    if (credential.hash) return res.json({ credential });
    if (!chain) refuse(503, "chain_unavailable", "Stellar anchoring is not configured.");
    const context = store.anchorContext(user.id, credential.id);
    if (!context.wallet) refuse(409, "wallet_required", "The learner has not linked a wallet yet.");
    let anchoring = inFlight.get(credential.id);
    if (!anchoring) {
      anchoring = Promise.resolve().then(async () => {
        const organizerId = sha256Hex(user.id);
        if (!store.organizerRegistered(user.id)) {
          await chain.registerOrganizer({ organizerId, name: profile.organizerName });
          store.markOrganizerRegistered(user.id);
        }
        const { hash, contractId } = await chain.issue({
          wallet: context.wallet, organizerId, kind: context.kind, eventId: sha256Hex(context.eventId),
          eventTitle: context.title, eventDate: context.eventDate, commitment: context.commitment,
        });
        return store.confirm(user.id, credential.id, hash, contractId);
      }).finally(() => inFlight.delete(credential.id));
      inFlight.set(credential.id, anchoring);
    }
    try {
      res.json({ credential: await anchoring });
    } catch {
      refuse(503, "chain_unavailable", "Stellar has not confirmed this credential.");
    }
  }));

  // Linking a wallet is permanent, so ownership is proven with a signed message (SEP-53,
  // e.g. Freighter's signMessage) before the address is stored.
  const challenges = new Map();
  const linkableAddress = (value, profile) => {
    if (typeof value !== "string" || !StrKey.isValidEd25519PublicKey(value)) {
      refuse(400, "invalid_address", "Provide a public Stellar account address.");
    }
    if (profile.role === "moderator") refuse(403, "role_required", "Moderators cannot link a wallet.");
    if (profile.address) refuse(409, "address_locked", "A wallet is already linked and cannot be changed.");
    if (store.addressOwner(value)) refuse(409, "address_taken", "This wallet belongs to another profile.");
    return value;
  };
  app.post("/api/profile/address/challenge", signedIn(null, (req, res, user, profile) => {
    const address = linkableAddress(req.body?.address, profile);
    const message = [
      "Link this Stellar wallet to my Genomap profile. This cannot be undone.",
      `Wallet: ${address}`, `Account: ${user.id}`, `Nonce: ${randomBytes(16).toString("hex")}`,
    ].join("\n");
    const challenge = { address, message, expires: Date.now() + 5 * 60_000 };
    if (req.body?.passphrase !== undefined) {
      // QR / WalletConnect flow: also hand back a transaction to sign instead of plain text.
      if (!proofNetworks.includes(req.body.passphrase)) refuse(400, "invalid_input", "Unsupported Stellar network.");
      Object.assign(challenge, { passphrase: req.body.passphrase }, proofTransaction(address, message, req.body.passphrase));
    }
    challenges.set(user.id, challenge);
    res.json({ message, xdr: challenge.xdr ?? null });
  }));
  app.post("/api/profile/address", signedIn(null, (req, res, user, profile) => {
    const address = linkableAddress(req.body?.address, profile);
    const challenge = challenges.get(user.id);
    challenges.delete(user.id);
    if (!challenge || challenge.address !== address || challenge.expires < Date.now()) {
      refuse(400, "challenge_required", "Request a new signing message and try again.");
    }
    const proven = req.body?.signedXdr !== undefined
      ? challenge.xdr && validTransactionProof(address, challenge, req.body.signedXdr)
      : validSignature(address, challenge.message, req.body?.signature);
    if (!proven) {
      refuse(400, "bad_signature", "The signature does not match this wallet.");
    }
    const linked = store.linkAddress(user.id, address);
    if (!linked) refuse(409, "address_locked", "A wallet is already linked and cannot be changed.");
    res.json({ profile: linked });
  }));
  app.post("/api/profile/username", signedIn(null, (req, res, user, profile) => {
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      refuse(400, "invalid_username", "Use 3 to 24 letters, numbers or underscores.");
    }
    if (profile.username) refuse(409, "username_locked", "Your username is already set.");
    if (store.usernameTaken(username)) refuse(409, "username_taken", "That username is taken.");
    const claimed = store.claimUsername(user.id, username);
    if (!claimed) refuse(409, "username_locked", "Your username is already set.");
    res.json({ profile: claimed });
  }));
  app.post("/api/profile/share", signedIn(null, (req, res, user) => {
    if (typeof req.body?.enabled !== "boolean") refuse(400, "invalid_input", "Specify whether sharing is enabled.");
    res.json({ profile: store.setSharing(user.id, req.body.enabled) });
  }));
  app.get("/api/public/:token", (req, res) => {
    const profile = shareId.test(req.params.token) && store.publicProfile(req.params.token);
    if (!profile) refuse(404, "profile_missing", "No shared profile was found.");
    res.json({ ...profile, network: chain?.network ?? null });
  });

  // Public validator: look a person up by username or linked wallet. Only profiles whose owner
  // turned public sharing on can be found.
  // The validator is not a public API. Machines need an agent key (the MCP server sends one); the
  // website's own pages get a short-lived signed cookie when the app loads, and are limited per address.
  const visitKey = authSecret ?? randomBytes(32).toString("base64url");
  const VISIT_SECONDS = 12 * 3600;
  const visitMac = (expires) => createHmac("sha256", visitKey).update(`visit.${expires}`).digest("base64url");
  const hasVisit = (req) => {
    const [expires, mac] = /(?:^|;\s*)gm_v=([^;]+)/.exec(req.headers.cookie ?? "")?.[1]?.split(".") ?? [];
    if (!expires || !mac || Number(expires) < Date.now()) return false;
    const want = Buffer.from(visitMac(expires));
    const got = Buffer.from(mac);
    return want.length === got.length && timingSafeEqual(want, got);
  };
  app.use("/api/validate", (req, _res, next) => {
    const header = req.get("authorization");
    if (header) {
      const userId = agents.resolve(/^Bearer (\S+)$/.exec(header)?.[1]);
      if (!userId) refuse(401, "invalid_token", "Use a valid Genomap key.");
      if (!["recruiter", "moderator"].includes(agentRole(store.profile(userId)))) refuse(403, "role_required", "This account's role cannot use this.");
      if (!withinLimit(userId, 120)) refuse(429, "rate_limited", "Too many requests. Wait a minute.");
      return next();
    }
    const fromSite = req.headers.host === new URL(origin).host && hasVisit(req)
      && [undefined, "same-origin"].includes(req.get("sec-fetch-site"));
    if (!fromSite) refuse(401, "key_required", "This lookup is available on the website, or through MCP with a Genomap key.");
    if (!withinLimit(`visit:${req.ip}`, 40)) refuse(429, "rate_limited", "Too many requests. Wait a minute.");
    next();
  });
  const lookup = (query) => {
    const card = queryText.test(query) && store.validate(query);
    if (!card) refuse(404, "profile_missing", "No public profile was found.");
    return card;
  };
  app.get("/api/validate/:query", (req, res) => {
    const { name, username, address, credentials } = lookup(req.params.query);
    res.json({ name, username, wallet: address, network: chain?.network ?? null, credentials });
  });
  // Compare the database copy with what the contract holds for this wallet.
  const compareWithChain = async (address, credentials) => {
    if (!chain) refuse(503, "chain_unavailable", "Stellar verification is not configured.");
    if (!address) refuse(409, "wallet_missing", "This profile has not linked a wallet.");
    let records;
    try {
      records = await chain.recordsOf(address);
    } catch {
      refuse(503, "chain_unavailable", "Stellar could not be reached. Try again in a moment.");
    }
    const held = new Set(records.map((record) => record.commitment));
    const known = new Set(credentials.map((credential) => credential.commitment));
    return {
      wallet: address, network: chain.network, contractId: chain.contractId,
      checkedAt: new Date().toISOString(),
      results: credentials.map(({ id, hash, commitment }) => ({
        id, status: !hash ? "local_only" : held.has(commitment) ? "match" : "missing_on_chain",
      })),
      onChainOnly: records.filter((record) => !known.has(record.commitment)).length,
      records,
    };
  };
  app.get("/api/validate/:query/verify", async (req, res) => {
    const card = lookup(req.params.query);
    res.json(await compareWithChain(card.address, card.credentials));
  });
  // The same comparison for your own trail, even while your profile is private.
  app.get("/api/me/verify", signedIn(null, async (_req, res, user, profile) => {
    res.json(await compareWithChain(profile.address, store.credentials(user.id, false)));
  }));
  app.use("/api", (_req, _res, next) => next(new HttpError(404, "missing", "No endpoint was found.")));

  const send = (path) => (_req, res, next) => res.sendFile(join(root, path), (error) => {
    if (error) next(error);
  });
  app.use("/assets", express.static(join(root, "assets"), { index: false, redirect: false }));
  app.use("/pilot-assets", express.static(join(root, "dist"), { index: false, redirect: false }));
  // One single-page app serves every screen; the client reads the path and picks the language.
  // Paths that look like files (a dot) are never answered with the app, so /.env stays a 404.
  const markVisit = (_req, res, next) => {
    const expires = String(Date.now() + VISIT_SECONDS * 1000);
    res.append("Set-Cookie", `gm_v=${expires}.${visitMac(expires)}; Path=/; Max-Age=${VISIT_SECONDS}; HttpOnly; SameSite=Strict${origin.startsWith("https:") ? "; Secure" : ""}`);
    next();
  };
  app.get(/^\/(?!api(?:\/|$)|assets\/|pilot-assets\/)[^.]*$/, markVisit, send("dist/index.html"));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message } });
    }
    const status = [400, 404, 413].includes(error.status) ? error.status : 500;
    res.status(status).json({ error: { code: status === 500 ? "internal" : "bad_request", message: "The request could not be completed." } });
  });
  return { app, auth, store, db, origin };
}
