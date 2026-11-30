import { createHash, randomBytes } from "node:crypto";

// Access for AI agents (the MCP server). Two ways in, one identity:
//   - a personal API key ("gmk_…"), one per account, shown once and replaced when rotated;
//   - OAuth 2.1 (authorization code + PKCE) for connectors such as Claude on the web ("gmo_…").
// Only hashes are stored, so a leaked database cannot be replayed.
const sha = (value) => createHash("sha256").update(value).digest("hex");
const secret = (prefix) => `${prefix}${randomBytes(32).toString("base64url")}`;
const now = () => Date.now();
const iso = () => new Date().toISOString();

export const ACCESS_TTL = 60 * 60_000;
export const REFRESH_TTL = 30 * 24 * 60 * 60_000;
const CODE_TTL = 5 * 60_000;
const MAX_CLIENTS = 2000;

/** Loopback over http is allowed for local tools; everything else must be https. */
export function allowedRedirect(value) {
  if (typeof value !== "string" || value.length > 300 || !URL.canParse(value)) return false;
  const url = new URL(value);
  if (url.hash) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}

export function createAgentAccess(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_key (
      userId TEXT PRIMARY KEY REFERENCES "user"(id), hash TEXT NOT NULL UNIQUE, hint TEXT NOT NULL,
      createdAt TEXT NOT NULL, lastUsedAt TEXT
    );
    CREATE TABLE IF NOT EXISTS oauth_client (id TEXT PRIMARY KEY, name TEXT NOT NULL, redirectUris TEXT NOT NULL, createdAt TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS oauth_code (
      hash TEXT PRIMARY KEY, clientId TEXT NOT NULL, userId TEXT NOT NULL, redirectUri TEXT NOT NULL,
      challenge TEXT NOT NULL, expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS oauth_token (
      hash TEXT PRIMARY KEY, kind TEXT NOT NULL, clientId TEXT NOT NULL, userId TEXT NOT NULL, expires INTEGER NOT NULL
    );
  `);
  const get = (sql, ...v) => db.prepare(sql).get(...v);
  const run = (sql, ...v) => db.prepare(sql).run(...v);

  const issueTokens = (clientId, userId) => {
    const access = secret("gmo_");
    const refresh = secret("gmr_");
    run("INSERT INTO oauth_token (hash,kind,clientId,userId,expires) VALUES (?,?,?,?,?)", sha(access), "access", clientId, userId, now() + ACCESS_TTL);
    run("INSERT INTO oauth_token (hash,kind,clientId,userId,expires) VALUES (?,?,?,?,?)", sha(refresh), "refresh", clientId, userId, now() + REFRESH_TTL);
    return { access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL / 1000, refresh_token: refresh };
  };

  return {
    keyInfo(userId) {
      return get("SELECT hint,createdAt,lastUsedAt FROM agent_key WHERE userId=?", userId) ?? null;
    },
    /** Create or replace the account's key. The plain key is returned once and never stored. */
    rotateKey(userId) {
      const key = secret("gmk_");
      run(`INSERT INTO agent_key (userId,hash,hint,createdAt) VALUES (?,?,?,?)
        ON CONFLICT(userId) DO UPDATE SET hash=excluded.hash,hint=excluded.hint,createdAt=excluded.createdAt,lastUsedAt=NULL`,
      userId, sha(key), key.slice(-4), iso());
      return key;
    },
    /** Remove the key and sign every connected app out. */
    revokeAll(userId) {
      run("DELETE FROM agent_key WHERE userId=?", userId);
      run("DELETE FROM oauth_token WHERE userId=?", userId);
      run("DELETE FROM oauth_code WHERE userId=?", userId);
    },
    /** The account behind a bearer credential, or null. */
    resolve(bearer) {
      if (typeof bearer !== "string" || bearer.length > 200) return null;
      if (bearer.startsWith("gmk_")) {
        const row = get("SELECT userId FROM agent_key WHERE hash=?", sha(bearer));
        if (row) run("UPDATE agent_key SET lastUsedAt=? WHERE userId=?", iso(), row.userId);
        return row?.userId ?? null;
      }
      if (bearer.startsWith("gmo_")) {
        const row = get("SELECT userId,expires FROM oauth_token WHERE hash=? AND kind='access'", sha(bearer));
        return row && row.expires > now() ? row.userId : null;
      }
      return null;
    },
    registerClient(name, redirectUris) {
      if (get("SELECT COUNT(*) AS n FROM oauth_client").n >= MAX_CLIENTS) return null;
      const id = `gmc_${randomBytes(16).toString("base64url")}`;
      run("INSERT INTO oauth_client (id,name,redirectUris,createdAt) VALUES (?,?,?,?)", id, name, JSON.stringify(redirectUris), iso());
      return id;
    },
    client(id) {
      const row = typeof id === "string" ? get("SELECT id,name,redirectUris FROM oauth_client WHERE id=?", id) : null;
      return row && { id: row.id, name: row.name, redirectUris: JSON.parse(row.redirectUris) };
    },
    makeCode({ clientId, userId, redirectUri, challenge }) {
      const code = secret("gmc_");
      run("DELETE FROM oauth_code WHERE expires < ?", now());
      run("INSERT INTO oauth_code (hash,clientId,userId,redirectUri,challenge,expires) VALUES (?,?,?,?,?,?)",
        sha(code), clientId, userId, redirectUri, challenge, now() + CODE_TTL);
      return code;
    },
    /** Authorization code + PKCE (S256) for tokens. A code works once. */
    exchangeCode({ code, clientId, redirectUri, verifier }) {
      const row = typeof code === "string" ? get("SELECT * FROM oauth_code WHERE hash=?", sha(code)) : null;
      if (row) run("DELETE FROM oauth_code WHERE hash=?", row.hash);
      if (!row || row.expires < now() || row.clientId !== clientId || row.redirectUri !== redirectUri) return null;
      if (typeof verifier !== "string" || verifier.length < 43 || verifier.length > 128) return null;
      if (createHash("sha256").update(verifier).digest("base64url") !== row.challenge) return null;
      return issueTokens(clientId, row.userId);
    },
    /** Refresh tokens rotate: each one is used once. */
    refresh({ token, clientId }) {
      const row = typeof token === "string" ? get("SELECT * FROM oauth_token WHERE hash=? AND kind='refresh'", sha(token)) : null;
      if (row) run("DELETE FROM oauth_token WHERE hash=?", row.hash);
      if (!row || row.expires < now() || row.clientId !== clientId) return null;
      return issueTokens(clientId, row.userId);
    },
  };
}
