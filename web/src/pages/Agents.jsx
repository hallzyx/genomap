import React, { useEffect, useState } from "react";
import { ErrorNote, Icon, useCopy } from "../ui.jsx";
import { Page } from "../Shell.jsx";
import { Link } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

const RETURN_KEY = "gm-return";

function Snippet({ label, text }) {
  const { t } = useI18n();
  const [copied, copy] = useCopy();
  return <div className="stack stack--tight">
    <span className="gm-label">{label}</span>
    <pre className="gm-code" style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{text}</pre>
    <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm" onClick={() => copy(text)}><Icon name="copy" />{copied ? t("home.copied") : t("home.copy")}</button>
  </div>;
}

/** Account > connect an AI agent: a personal key, or "add connector" in Claude on the web. */
export function AgentCard() {
  const { t } = useI18n();
  const { reload } = useSession();
  const [state, setState] = useState(null);
  const [fresh, setFresh] = useState(null); // the key, shown once
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api("/api/me/agent").then(setState).catch((failure) => setError(failure.code ?? "unknown"));
  useEffect(() => { load(); }, []);

  async function act(path, body, after) {
    setBusy(true);
    setError(null);
    try { after(await api(path, { body })); await load(); await reload(); }
    catch (failure) { setError(failure.code ?? "unknown"); }
    finally { setBusy(false); }
  }
  if (!state) return error ? <ErrorNote code={error} /> : null;

  const { role, recruiter, key, mcpUrl } = state;
  const url = mcpUrl ?? "https://<your-mcp-address>/mcp";
  const secret = fresh ?? "gmk_…";
  return <section className="gm-card card-stack" aria-labelledby="agent-title">
    <h2 id="agent-title" className="gm-h3">{t("agent.title")}</h2>
    <p className="gm-body">{t("agent.lead")}</p>

    {!role ? <>
      <p className="gm-small">{t("agent.none")}</p>
      <button type="button" className="gm-btn gm-btn--secondary gm-btn--sm" disabled={busy}
        onClick={() => act("/api/profile/recruiter", { enabled: true }, () => {})}>{t("agent.enableRecruiter")}</button>
    </> : <>
      <p className="gm-small"><b>{t(`agent.role.${role}`)}.</b> {t(`agent.scope.${role}`)}</p>

      <div className="stack stack--tight">
        <span className="gm-label">{t("agent.keyTitle")}</span>
        {fresh ? <>
          <p className="gm-small" role="status">{t("agent.keyOnce")}</p>
          <Snippet label={t("agent.yourKey")} text={fresh} />
        </> : key ? <p className="gm-small gm-mono">gmk_…{key.hint} · {t("agent.created")} {key.createdAt.slice(0, 10)} · {key.lastUsedAt ? `${t("agent.lastUsed")} ${key.lastUsedAt.slice(0, 10)}` : t("agent.neverUsed")}</p>
          : <p className="gm-small">{t("agent.noKey")}</p>}
        <div className="row">
          <button type="button" className="gm-btn gm-btn--secondary gm-btn--sm" disabled={busy}
            onClick={() => { if (!key || confirm(t("agent.rotateConfirm"))) act("/api/me/agent/key", {}, (r) => setFresh(r.key)); }}>
            {key ? t("agent.rotate") : t("agent.create")}
          </button>
          {key ? <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm" disabled={busy}
            onClick={() => { if (confirm(t("agent.revokeConfirm"))) act("/api/me/agent/revoke", {}, () => setFresh(null)); }}>{t("agent.revoke")}</button> : null}
        </div>
      </div>

      <div className="stack">
        <Snippet label="Claude Code" text={`claude mcp add --transport http genomap ${url} --header "Authorization: Bearer ${secret}"`} />
        <Snippet label="Codex (~/.codex/config.toml)" text={`[mcp_servers.genomap]\nurl = "${url}"\nbearer_token_env_var = "GENOMAP_API_KEY"\n\n# export GENOMAP_API_KEY=${secret}`} />
        <div className="stack stack--tight">
          <span className="gm-label">Claude (web / desktop)</span>
          <p className="gm-small">{t("agent.web")}</p>
          <span className="gm-addr">{url}</span>
        </div>
      </div>
      {!mcpUrl ? <p className="gm-small">{t("agent.noUrl")}</p> : null}
      {recruiter && role === "recruiter" ? <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm" disabled={busy}
        onClick={() => { if (confirm(t("agent.disableConfirm"))) act("/api/profile/recruiter", { enabled: false }, () => setFresh(null)); }}>{t("agent.disableRecruiter")}</button> : null}
    </>}
    <ErrorNote code={error} />
  </section>;
}

/** The consent screen a connector (Claude on the web) opens at /oauth/authorize. */
export function Connect() {
  const { t } = useI18n();
  const { loading, data } = useSession();
  const query = new URLSearchParams(location.search);
  const ask = {
    client_id: query.get("client_id") ?? "", redirect_uri: query.get("redirect_uri") ?? "",
    state: query.get("state") ?? undefined, code_challenge: query.get("code_challenge") ?? "",
  };
  const valid = query.get("response_type") === "code" && query.get("code_challenge_method") === "S256" && ask.client_id && ask.redirect_uri && ask.code_challenge;
  const [client, setClient] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data || !valid) return;
    api(`/api/oauth/client?${new URLSearchParams({ client_id: ask.client_id, redirect_uri: ask.redirect_uri })}`)
      .then(setClient).catch((failure) => setError(failure.code ?? "unknown"));
  }, [data, valid]);

  async function decide(approve) {
    setBusy(true);
    setError(null);
    try {
      const { redirect } = await api("/api/oauth/approve", { body: { ...ask, approve } });
      try { sessionStorage.removeItem(RETURN_KEY); } catch { /* optional */ }
      location.assign(redirect);
    } catch (failure) { setError(failure.code ?? "unknown"); setBusy(false); }
  }

  if (loading) return <Page narrow><p role="status" className="gm-body">{t("common.loading")}</p></Page>;
  if (!valid) return <Page narrow><ErrorNote code="invalid_input" /></Page>;
  if (!data) {
    try { sessionStorage.setItem(RETURN_KEY, location.pathname + location.search); } catch { /* optional */ }
    return <Page narrow><section className="gm-card gm-card--raised card-stack">
      <h1 className="gm-h2">{t("connect.signinTitle")}</h1>
      <p className="gm-body">{t("connect.signinLead")}</p>
      <div className="row">
        <Link className="gm-btn gm-btn--primary" to="/signin">{t("nav.signin")}</Link>
        <Link className="gm-btn gm-btn--secondary" to="/join">{t("nav.join")}</Link>
      </div>
    </section></Page>;
  }
  return <Page narrow><section className="gm-card gm-card--raised card-stack">
    <span className="gm-label">Genomap</span>
    <h1 className="gm-h2">{t("connect.title", { app: client?.name ?? "…" })}</h1>
    {client && !client.role ? <>
      <p className="gm-body">{t("connect.noRole")}</p>
      <Link className="gm-btn gm-btn--secondary" to="/app/settings">{t("connect.goSettings")}</Link>
    </> : client ? <>
      <p className="gm-body">{t("connect.lead", { role: t(`agent.role.${client.role}`) })}</p>
      <p className="gm-small">{t(`agent.scope.${client.role}`)}</p>
      <p className="gm-small">{t("connect.readOnly")}</p>
      <div className="row">
        <button type="button" className="gm-btn gm-btn--primary" disabled={busy} onClick={() => decide(true)}>{t("connect.allow")}</button>
        <button type="button" className="gm-btn gm-btn--ghost" disabled={busy} onClick={() => decide(false)}>{t("connect.deny")}</button>
      </div>
    </> : null}
    <ErrorNote code={error} />
  </section></Page>;
}
