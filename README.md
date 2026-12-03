# Genomap

**Your path is your proof.** Genomap gives builders in the Stellar ecosystem a verifiable trail: every event they attend, win, speak at or help run becomes a *mark*, signed by an approved organizer and anchored on Stellar against the builder's wallet. Anyone can validate a trail by username or wallet.

- **Builders** sign up, claim a public username, and link one Stellar wallet. The wallet is permanent: it needs a signed message (SEP-53, for example from Freighter) and can never be changed or removed.
- **Organizers** ask for access with a form. A moderator reviews them by hand, outside the app, and approves. Approved organizers create events and sign marks by typing a builder's check-in code.
- **Moderators** approve organizers. Create the first one with `npm run bootstrap:moderator` (below).
- **Recruiters and agents** use the public validator (`/validate`, `/v/<username-or-wallet>`) or the JSON API.

**New here? See the screenshot tour: [WALKTHROUGH.md](WALKTHROUGH.md).**

The app is React (Vite), Express, Better Auth and SQLite, plus a Soroban contract in `contracts/attendance`. The interface follows the brand system in [`design/DESIGN.md`](design/DESIGN.md) and picks Spanish or English from the browser, with a visible switch.

## Start locally

Use Node.js 22.13 or newer. From the repository root on Windows:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd start
```

Keep `.env` private. Both `npm start` and `npm run bootstrap:moderator` load it from the project root. The file is optional, and server environment variables take precedence.

Open <http://127.0.0.1:4173/>. One single-page app serves every screen from the same origin as the API, so use the server URL, not a `file://` URL. `design/preview.html` is the standalone style guide.

- The default database is `.pilot-data/genomap.sqlite`. Set `GENOMAP_DB_PATH` to use a different file.
- The server binds to `127.0.0.1` by default. Set `GENOMAP_PORT` to change port, then use that port in the URL.
- Without `GENOMAP_AUTH_SECRET`, the server generates a new signing secret at startup. Restarting requires signing in again; accounts and records remain in SQLite.

## Configure a server

Create a separate `.env` on the server. For a reverse proxy that terminates HTTPS:

| Variable | Setting |
| --- | --- |
| `GENOMAP_PUBLIC_ORIGIN` | Exact public origin, such as `https://genomap.example.com`, with no path or trailing slash. |
| `GENOMAP_AUTH_SECRET` | Stable, randomly generated secret of at least 32 characters. Keep it out of Git. |
| `GENOMAP_HOST` | Keep `127.0.0.1` if the proxy can reach it; set `0.0.0.0` only if the proxy needs to reach the service over a private network. |
| `GENOMAP_PORT` | Internal port; the default is `4173`. |

Have the proxy preserve the public `Host` header. Do not expose the internal HTTP port directly to the Internet. Persist `.pilot-data/` (or the directory containing your configured SQLite path) across restarts.

## Deploy with Docker Compose

`docker-compose.yml` builds one image and runs two services behind a reverse proxy such as Traefik (for example on Dokploy). It publishes **no host ports**; the proxy routes to the internal ports.

| Service | Internal port | What it is |
| --- | --- | --- |
| `app` | 4173 | Website and API. Point your domain here. |
| `mcp` | 4174 | MCP server at `/mcp` (health at `/health`). Optional: give it a domain only if agents need to reach it. |

1. Set these variables in your deploy platform (or a private `.env` next to the compose file):

   ```dotenv
   GENOMAP_PUBLIC_ORIGIN=https://genomap.example.com
   GENOMAP_AUTH_SECRET=<random, at least 32 characters>
   GENOMAP_STELLAR_ISSUER_SECRET=<S... seed of the TESTNET publisher account>
   # Optional: GENOMAP_STELLAR_CONTRACT_ID=<another contract>
   ```

   `GENOMAP_PUBLIC_ORIGIN` must match the domain exactly (https, no trailing slash). Requests with any other `Host` get `421`.
2. Deploy, then attach your domain to the `app` service on port `4173`.
3. Create the first moderator by adding two more variables and deploying (no terminal needed):

   ```dotenv
   GENOMAP_MODERATOR_EMAIL=you@example.com
   GENOMAP_MODERATOR_PASSWORD=<12 to 128 characters>
   ```

   The app creates the account on startup if the email is new, and says so in its log. It never promotes or changes an existing account. After the first sign-in, remove `GENOMAP_MODERATOR_PASSWORD` and redeploy.

Accounts and marks live in the `genomap-data` volume, so they survive redeploys. Back it up, and do not remove it with `docker compose down -v`.

Notes: the MCP service authenticates every request against the app (keys or OAuth). Behind a proxy, the sign-in rate limit (100 requests per minute) is shared by all visitors because the app sees the proxy's address.

## Try the roles

1. Create a builder account. Claim a username, then link a wallet. With Freighter installed, **Connect Freighter** does it in one step; **Use another wallet** lets you paste an address and a signature. If `WALLETCONNECT_PROJECT_ID` is set (a free project ID from cloud.reown.com), **Connect with QR** also appears: scan the code with a Stellar phone wallet that supports WalletConnect (Freighter Mobile, LOBSTR). Phone wallets can't sign free text, so they sign a throwaway proof transaction that is never submitted.
2. Create another account and ask to become an organizer. A moderator approves it from their queue. The organizer then sees events and the check-in panel after refreshing.
3. As the organizer, create an event, pick what the builder did (attended, won, staff, speaker) and enter the builder's check-in code (shown on their dashboard as text and QR). Duplicate marks for the same person, event and kind are rejected.
4. As the builder, turn on the public profile. Anyone can now open `/v/<username>` or `/v/<wallet>`.

### Create a local moderator

Run this from the repository root against the same database as the app. Use a **new** email and your own password (12–128 characters); an existing account is not promoted by this command.

```powershell
$env:GENOMAP_MODERATOR_EMAIL = Read-Host 'New moderator email'
$password = Read-Host 'Moderator password' -AsSecureString
$env:GENOMAP_MODERATOR_PASSWORD = [pscredential]::new('moderator', $password).GetNetworkCredential().Password
try {
  npm.cmd run bootstrap:moderator
} finally {
  Remove-Item Env:GENOMAP_MODERATOR_PASSWORD, Env:GENOMAP_MODERATOR_EMAIL
  $password.Dispose()
}
```

Self-registration never grants organizer or moderator permissions.

## Public API

No key is needed for the public lookup. Only profiles whose owners turned on the public profile are found.

| Request | Returns |
| --- | --- |
| `GET /api/validate/<username-or-wallet>` | Name, username, wallet, network and the marks (`kind`, `title`, `eventDate`, `organizer`, `status`, `hash`). |
| `GET /api/validate/<username-or-wallet>/verify` | Compares each mark with what the contract holds for that wallet: `match`, `missing_on_chain` or `local_only`, plus the on-chain records. Needs Stellar anchoring configured. |

`status` is `confirmed` when the mark is anchored on Stellar and `unanchored` when it is signed and stored only in Genomap.

## MCP server for agents

A read-only [MCP](https://modelcontextprotocol.io) server lets an AI agent read Genomap. It can never sign or change anything. Every agent connects **as a Genomap account**, and the account's role decides what it can read:

| Role | How to get access | Tools |
| --- | --- | --- |
| Recruiter | Account → *Connect an AI agent* → "I'm a recruiter" | `search_builders`, `validate_builder`, `verify_builder` (public profiles only) |
| Organizer | Approved organizer | `list_events`, `event_marks` (only their own events) |
| Moderator | Moderator account | Everything: all of the above for every event, plus `list_organizers`, `platform_stats` |

Two ways to connect, both from **Account → Connect an AI agent**:

1. **Personal key** (`gmk_…`) for terminals and IDEs: one per account, shown once, replaced when rotated, revocable. Only its hash is stored.
   ```bash
   claude mcp add --transport http genomap https://mcp.example.com/mcp --header "Authorization: Bearer gmk_..."
   ```
   For Codex use `bearer_token_env_var = "GENOMAP_API_KEY"` under `[mcp_servers.genomap]` in `~/.codex/config.toml`.
2. **OAuth** (authorization code + PKCE, dynamic client registration) for Claude on the web or desktop: **Settings → Connectors → Add custom connector**, paste the MCP address and sign in. No key, no terminal. Revoking in Account signs these apps out too.

Each account is limited to 120 requests per minute.

### Deploying the MCP service

Connectors discover the sign-in from the MCP address. Either give the `mcp` service its own domain (for example `mcp.example.com`; note that Cloudflare's free certificate does not cover two-level names such as `mcp.app.example.com`), or **share the app's domain**: route the path `/mcp` of the app's domain to the `mcp` service (port 4174, path `/`-prefix kept, no path stripping) and set `GENOMAP_MCP_PUBLIC_URL=https://app.example.com/mcp`. In that case the app itself serves `/.well-known/oauth-protected-resource`. Set:

| Variable | Setting |
| --- | --- |
| `GENOMAP_MCP_PUBLIC_URL` | Full MCP address, for example `https://mcp.example.com/mcp`. Set it on `app` (shown to people in Account) and on `mcp`. |
| `GENOMAP_PUBLIC_ORIGIN` | The app's origin. The `mcp` service points connectors here to sign in. |
| `GENOMAP_URL` | The app as the `mcp` service reaches it. Default `http://127.0.0.1:4173` (`http://app:4173` in Compose). |
| `GENOMAP_MCP_HOST` / `GENOMAP_MCP_PORT` | HTTP bind address (default `127.0.0.1`; `0.0.0.0` in a container) and port (default `4174`). |

Requests to `/mcp` without a valid key or token get `401` with a `WWW-Authenticate` header pointing at `/.well-known/oauth-protected-resource`; the app serves the matching `/.well-known/oauth-authorization-server`. Behind a proxy, keep both services on HTTPS.

### Local (stdio)

For agent hosts that launch the server themselves. Without a key only the public lookups (`validate_builder`, `verify_builder`) exist; with `GENOMAP_API_KEY` you get your role's tools.

```json
{ "mcpServers": { "genomap": { "command": "node", "args": ["/path/to/genomap/mcp/index.js"], "env": { "GENOMAP_URL": "https://genomap.example.com", "GENOMAP_API_KEY": "gmk_..." } } } }
```

`verify_builder` calls Stellar on every request. Avoid ports blocked by `fetch` (for example 4190) for the Genomap app.

## Build the contract natively on Windows

With Rust, Stellar CLI, and the `wasm32v1-none` Rust target installed, run from `contracts/attendance`:

```powershell
cargo fmt --check
cargo test --locked
cargo build --locked --target wasm32v1-none --release
stellar --no-cache contract info interface --wasm target/wasm32v1-none/release/genomap_attendance.wasm
cargo test --locked compiled_registry_executes_in_soroban_host -- --ignored
```

The last test executes the actual compiled Wasm in the Soroban test host. Building or running this test does **not** deploy a contract to a ledger. See the [contract notes](contracts/attendance/README.md).

## Optional local Stellar anchoring

Leave the three variables unset to run without a ledger. To anchor records, set all three in the server process environment before startup:

| Variable | Value |
| --- | --- |
| `GENOMAP_STELLAR_RPC_URL` | An already-running HTTP RPC on `127.0.0.1` using the Stellar standalone network. |
| `GENOMAP_STELLAR_CONTRACT_ID` | The locally deployed registry contract ID. |
| `GENOMAP_STELLAR_ISSUER_SECRET` | The secret seed of the configured local publisher, kept in the server process only. |

When an organizer signs a mark for a builder who has linked a wallet, the app registers the organizer on the contract once and writes the record to the builder's wallet. A mark shows as anchored only after the transaction succeeds; otherwise it stays signed and unanchored and the organizer can retry. The contract stores the wallet, kind, event title and date, organizer id and a hash of the full off-chain record. Names, emails and bios stay off-chain.

The publisher is the platform's account, not a builder or organizer wallet. Anchoring shows the platform recorded an organizer's attestation; it does not independently establish that a builder attended.

## Verify on Stellar Testnet

From the repository root, use the PowerShell terminal where `stellar keys ls` shows the authorized alias. Build the Wasm first with the native instructions above; Docker is not required.

```powershell
npm.cmd run verify:testnet -- zkoster-admin
```

This mutates **SDF Stellar Testnet only**. It resolves the existing CLI identity before contacting Testnet, checks the official Testnet RPC's passphrase, and uses Friendbot only if the account is missing. It uploads the compiled Wasm, deploys the contract with that account as admin, approves a synthetic organizer, writes one synthetic record to a random wallet, and reads it back. Only the CLI signs; the script never prints or exports a seed and never reads application records.

On success the command prints a verified result with the contract ID and transaction hashes. It keeps a nonsecret journal at `.pilot-data/genomap-testnet-verification.json`. If the run stops after creating this journal, inspect the hashes on Testnet before doing anything else. The script will not repeat a submission or create a second deployment while the journal exists.

To use a verified contract, edit these entries in the application's private `.env` and restart it. This does not redeploy the contract:

```dotenv
GENOMAP_STELLAR_NETWORK=testnet
GENOMAP_STELLAR_ISSUER_ALIAS=zkoster-admin
GENOMAP_STELLAR_CONTRACT_ID=<verified contractId>
```

### Choose how the server signs on Testnet

Set **exactly one** of these; the server refuses to start with both or neither:

| Where | Setting |
| --- | --- |
| Your own computer (Stellar CLI installed) | `GENOMAP_STELLAR_ISSUER_ALIAS=zkoster-admin`. The alias only exists on machines where `stellar keys add` was run, so it does not work on a clean server. |
| A clean VPS (no CLI) | `GENOMAP_STELLAR_ISSUER_SECRET=S…`, the secret seed of the **Testnet** publisher account, in that server's private `.env`. Never commit it, never reuse a Mainnet key, and rotate it if the file leaks. |

Both sign for the same publisher account, so the deployed contract keeps working. Mainnet is not supported by this mode.

Leave `GENOMAP_STELLAR_RPC_URL` unset in Testnet mode. The app uses SDF's official HTTPS endpoint and does not accept alternatives or redirects. Leave `GENOMAP_DB_PATH` unset: Testnet uses `.pilot-data/genomap-testnet.sqlite`, separate from the standalone database. Bootstrap a separate moderator and use fictional data in this database. Testnet has no production permanence and [resets periodically](https://developers.stellar.org/docs/networks#testnet-and-futurenet-data-reset); redeploy and update the contract ID if it does.

## Known limits

No browser camera scanner for check-in codes (organizers type or paste them), no account recovery flow, no Mainnet, and no app hosting is included. Do not use test credentials or publisher keys on any other environment.
