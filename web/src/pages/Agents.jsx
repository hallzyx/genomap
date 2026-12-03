import React, { useEffect, useState } from "react";
import { CopyButton, ErrorNote, Icon, Logo, Skeleton } from "../ui.jsx";
import { Page } from "../Shell.jsx";
import { Link } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

const RETURN_KEY = "gm-return";

export function Snippet({ label, text }) {
  return <div className="snippet">
    {label ? <span className="snippet__label gm-label">{label}</span> : null}
    <pre className="gm-code snippet__code" tabIndex={0}>{text}</pre>
    <CopyButton text={text} className="snippet__copy gm-btn gm-btn--secondary gm-btn--sm" />
  </div>;
}

const CLIENTS = [["web", "globe"], ["code", "terminal"], ["codex", "terminal"]];

/** Tabs with the ARIA tab pattern: arrows move between clients. */
function ClientTabs({ value, onChange }) {
  const { t } = useI18n();
  const keys = CLIENTS.map(([key]) => key);
  const move = (event) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = keys[(keys.indexOf(value) + step + keys.length) % keys.length];
    onChange(next);
    event.currentTarget.parentElement.querySelector(`[data-key="${next}"]`)?.focus();
  };
  return <div className="tabs" role="tablist" aria-label={t("agent.pick")}>
    {CLIENTS.map(([key, icon]) => <button key={key} type="button" role="tab" id={`tab-${key}`} data-key={key} aria-selected={value === key} aria-controls={`panel-${key}`}
      tabIndex={value === key ? 0 : -1} onClick={() => onChange(key)} onKeyDown={move}><Icon name={icon} />{t(`agent.tabs.${key}`)}</button>)}
  </div>;
}

function Steps({ children }) {
  return <ol className="num-steps">{React.Children.toArray(children).map((child, index) => <li key={index}><span className="num-steps__n">{index + 1}</span><div className="num-steps__body">{child}</div></li>)}</ol>;
}

/** Account > connect an AI agent: a personal key, or "add connector" in Claude on the web. */
export function AgentCard() {
  const { t } = useI18n();
  const { reload } = useSession();
  const [state, setState] = useState(null);
  const [fresh, setFresh] = useState(null); // the key, shown once
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [client, setClient] = useState("web");

  const load = () => api("/api/me/agent").then(setState).catch((failure) => setError(failure.code ?? "unknown"));
  useEffect(() => { load(); }, []);

  async function act(path, body, after) {
    setBusy(true);
    setError(null);
    try { after(await api(path, { body })); await load(); await reload(); }
    catch (failure) { setError(failure.code ?? "unknown"); }
    finally { setBusy(false); }
  }
  const head = <div className="settings-head">
    <span className="setup-card__icon"><Icon name="bot" /></span>
    <div className="stack stack--tight"><h2 id="agent-title" className="card-title">{t("agent.title")}</h2><p className="gm-small">{t("agent.lead")}</p></div>
  </div>;
  if (!state) return <section className="gm-card settings-card agent" aria-labelledby="agent-title">{head}{error ? <ErrorNote code={error} /> : <Skeleton lines={3} />}</section>;

  const { role, recruiter, key, mcpUrl } = state;
  const url = mcpUrl ?? "https://<your-mcp-address>/mcp";
  const secret = fresh ?? "gmk_…";
  const keyBox = <div className="key-box">
    <div className="key-box__row">
      <span className="key-box__icon"><Icon name="key" /></span>
      <div className="key-box__text">
        <b>{t("agent.keyTitle")}</b>
        {key ? <span className="gm-small"><span className="pass__mono">gmk_…{key.hint}</span> · {t("agent.created")} {key.createdAt.slice(0, 10)} · {key.lastUsedAt ? `${t("agent.lastUsed")} ${key.lastUsedAt.slice(0, 10)}` : t("agent.neverUsed")}</span>
          : <span className="gm-small">{t("agent.noKey")}</span>}
      </div>
      <div className="row">
        <button type="button" className="gm-btn gm-btn--secondary gm-btn--sm" disabled={busy}
          onClick={() => { if (!key || confirm(t("agent.rotateConfirm"))) act("/api/me/agent/key", {}, (r) => setFresh(r.key)); }}>
          <Icon name={key ? "refresh" : "plus"} />{key ? t("agent.rotate") : t("agent.create")}
        </button>
        {key ? <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm" disabled={busy}
          onClick={() => { if (confirm(t("agent.revokeConfirm"))) act("/api/me/agent/revoke", {}, () => setFresh(null)); }}>{t("agent.revoke")}</button> : null}
      </div>
    </div>
    {fresh ? <div className="key-box__fresh" role="status">
      <p className="gm-small"><Icon name="lock" />{t("agent.keyOnce")}</p>
      <Snippet label={t("agent.yourKey")} text={fresh} />
    </div> : null}
  </div>;

  return <section className="gm-card settings-card agent" aria-labelledby="agent-title">
    {head}
    {!role ? <div className="agent-optin">
      <ul className="benefits">
        {["b1", "b2", "b3"].map((item) => <li key={item}><Icon name={{ b1: "search", b2: "knot", b3: "lock" }[item]} /><span>{t(`agent.${item}`)}</span></li>)}
      </ul>
      <p className="gm-small">{t("agent.none")}</p>
      <button type="button" className="gm-btn gm-btn--primary" disabled={busy}
        onClick={() => act("/api/profile/recruiter", { enabled: true }, () => {})}><Icon name="bot" />{t("agent.enableRecruiter")}</button>
    </div> : <>
      <p className="scope-line"><span className="role-badge role-badge--recruiter"><Icon name="bot" />{t(`agent.role.${role}`)}</span><span>{t(`agent.scope.${role}`)}</span></p>
      <ClientTabs value={client} onChange={setClient} />
      <div className="tab-panel" role="tabpanel" id={`panel-${client}`} aria-labelledby={`tab-${client}`}>
        {client === "web" ? <Steps>
          <p>{t("agent.steps.web1")}</p>
          <div className="stack stack--tight"><p>{t("agent.steps.web2")}</p><Snippet text={url} /></div>
          <p>{t("agent.steps.web3")}</p>
        </Steps> : client === "code" ? <Steps>
          <div className="stack stack--tight"><p>{t("agent.steps.key")}</p>{keyBox}</div>
          <div className="stack stack--tight"><p>{t("agent.steps.code2")}</p><Snippet text={`claude mcp add --transport http genomap ${url} --header "Authorization: Bearer ${secret}"`} /></div>
          <p>{t("agent.steps.try")}</p>
        </Steps> : <Steps>
          <div className="stack stack--tight"><p>{t("agent.steps.key")}</p>{keyBox}</div>
          <div className="stack stack--tight"><p>{t("agent.steps.codex2")}</p><Snippet label="~/.codex/config.toml" text={`[mcp_servers.genomap]\nurl = "${url}"\nbearer_token_env_var = "GENOMAP_API_KEY"`} /></div>
          <div className="stack stack--tight"><p>{t("agent.steps.codex3")}</p><Snippet text={`export GENOMAP_API_KEY=${secret}`} /></div>
        </Steps>}
      </div>
      {!mcpUrl ? <p className="gm-banner gm-banner--pending"><Icon name="bang" /><span>{t("agent.noUrl")}</span></p> : null}
      {client === "web" ? <details className="more"><summary><Icon name="chevron" />{t("agent.keyManage")}</summary>{keyBox}</details> : null}
      {recruiter && role === "recruiter" ? <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm agent__off" disabled={busy}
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

  const pair = <div className="consent__pair" aria-hidden="true">
    <span className="consent__app"><Icon name="bot" /></span>
    <span className="consent__wire"><i /><Icon name="lock" /><i /></span>
    <span className="consent__app consent__app--gm"><Logo height={20} /></span>
  </div>;
  if (loading) return <Page narrow><section className="consent gm-card gm-card--raised"><Skeleton lines={4} /></section></Page>;
  if (!valid) return <Page narrow><ErrorNote code="invalid_input" /></Page>;
  if (!data) {
    try { sessionStorage.setItem(RETURN_KEY, location.pathname + location.search); } catch { /* optional */ }
    return <Page narrow><section className="consent gm-card gm-card--raised gm-topo">
      {pair}
      <h1 className="consent__title">{t("connect.signinTitle")}</h1>
      <p className="gm-body">{t("connect.signinLead")}</p>
      <div className="row">
        <Link className="gm-btn gm-btn--primary" to="/signin">{t("nav.signin")}</Link>
        <Link className="gm-btn gm-btn--secondary" to="/join">{t("nav.join")}</Link>
      </div>
    </section></Page>;
  }
  return <Page narrow><section className="consent gm-card gm-card--raised gm-topo">
    {pair}
    <span className="gm-label">{t("connect.kicker")}</span>
    <h1 className="consent__title">{t("connect.title", { app: client?.name ?? "…" })}</h1>
    {!client && !error ? <Skeleton lines={3} /> : null}
    {client && !client.role ? <>
      <p className="gm-body">{t("connect.noRole")}</p>
      <Link className="gm-btn gm-btn--secondary" to="/app/settings#agent">{t("connect.goSettings")}</Link>
    </> : client ? <>
      <p className="gm-body">{t("connect.lead", { role: t(`agent.role.${client.role}`) })}</p>
      <ul className="consent__list">
        <li><Icon name="eye" /><span>{t(`agent.scope.${client.role}`)}</span></li>
        <li><Icon name="lock" /><span>{t("connect.readOnly")}</span></li>
        <li><Icon name="logout" /><span>{t("connect.revoke")}</span></li>
      </ul>
      <div className="consent__actions">
        <button type="button" className="gm-btn gm-btn--primary gm-btn--lg" disabled={busy} onClick={() => decide(true)}><Icon name="check" />{t("connect.allow")}</button>
        <button type="button" className="gm-btn gm-btn--secondary gm-btn--lg" disabled={busy} onClick={() => decide(false)}>{t("connect.deny")}</button>
      </div>
    </> : null}
    <ErrorNote code={error} />
  </section></Page>;
}
