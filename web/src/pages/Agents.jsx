import React, { useEffect, useState } from "react";
import { CopyButton, ErrorNote, Icon, Logo, PageHeader, Skeleton } from "../ui.jsx";
import { BackLink, Disclosure, ListGroup, ListRow, SectionCard, Sheet, Stepper, useConfirm, useToast } from "../kit.jsx";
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

/** The personal key: its status and the actions on it. The new key is shown once. */
function KeyBox({ agent, fresh, busy, onCreate, onRevoke }) {
  const { t } = useI18n();
  const { key } = agent;
  return <div className="key-box">
    <div className="key-box__row">
      <span className="key-box__icon"><Icon name="key" /></span>
      <div className="key-box__text">
        <b>{t("agent.keyTitle")}</b>
        {key ? <span className="gm-small"><span className="pass__mono">gmk_…{key.hint}</span> · {key.lastUsedAt ? `${t("agent.lastUsed")} ${key.lastUsedAt.slice(0, 10)}` : t("agent.neverUsed")}</span>
          : <span className="gm-small">{t("agent.noKey")}</span>}
      </div>
    </div>
    {fresh ? <div className="key-box__fresh" role="status">
      <p className="gm-small"><Icon name="lock" />{t("agent.keyOnce")}</p>
      <Snippet label={t("agent.yourKey")} text={fresh} />
    </div> : null}
    <div className="form__actions">
      <button type="button" className={`gm-btn gm-btn--sm ${key ? "gm-btn--soft" : "gm-btn--primary"}`} disabled={busy} onClick={onCreate}>
        <Icon name={key ? "refresh" : "plus"} />{key ? t("agent.rotate") : t("agent.create")}
      </button>
      {key ? <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm" disabled={busy} onClick={onRevoke}>{t("agent.revoke")}</button> : null}
    </div>
  </div>;
}

/** A guided sheet: one step at a time, with Back and Next. */
function AgentGuide({ client, onClose, agent, keyBox, fresh }) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const url = agent.mcpUrl ?? "https://<your-mcp-address>/mcp";
  const secret = fresh ?? "gmk_…";
  const steps = client === "web" ? [
    [t("agent.guide.web1"), <p key="a">{t("agent.steps.web1")}</p>],
    [t("agent.guide.web2"), <div key="b" className="sheet-stack"><p>{t("agent.steps.web2")}</p><Snippet text={url} /></div>],
    [t("agent.guide.web3"), <div key="c" className="sheet-stack"><p>{t("agent.steps.web3")}</p><p className="note note--info"><Icon name="sparkle" /><span>{t("agent.steps.try")}</span></p></div>],
  ] : client === "code" ? [
    [t("agent.guide.key"), <div key="a" className="sheet-stack"><p>{t("agent.steps.key")}</p>{keyBox}</div>],
    [t("agent.guide.code2"), <div key="b" className="sheet-stack"><p>{t("agent.steps.code2")}</p><Snippet text={`claude mcp add --transport http genomap ${url} --header "Authorization: Bearer ${secret}"`} />{fresh ? null : <p className="gm-small">{t("agent.replaceKey")}</p>}</div>],
    [t("agent.guide.try"), <p key="c" className="note note--info"><Icon name="sparkle" /><span>{t("agent.steps.try")}</span></p>],
  ] : [
    [t("agent.guide.key"), <div key="a" className="sheet-stack"><p>{t("agent.steps.key")}</p>{keyBox}</div>],
    [t("agent.guide.codex2"), <div key="b" className="sheet-stack"><p>{t("agent.steps.codex2")}</p><Snippet label="~/.codex/config.toml" text={`[mcp_servers.genomap]\nurl = "${url}"\nbearer_token_env_var = "GENOMAP_API_KEY"`} /></div>],
    [t("agent.guide.codex3"), <div key="c" className="sheet-stack"><p>{t("agent.steps.codex3")}</p><Snippet text={`export GENOMAP_API_KEY=${secret}`} />{fresh ? null : <p className="gm-small">{t("agent.replaceKey")}</p>}</div>],
  ];
  const last = step === steps.length - 1;
  return <Sheet open onClose={onClose} title={t(`agent.tabs.${client}`)} kicker={t("agent.guideKicker")}
    footer={<>
      {step > 0 ? <button type="button" className="gm-btn gm-btn--soft" onClick={() => setStep(step - 1)}>{t("common.back")}</button> : <span />}
      <button type="button" className="gm-btn gm-btn--primary" onClick={() => (last ? onClose() : setStep(step + 1))}>{last ? t("common.done") : t("common.next")}</button>
    </>}>
    <div className="sheet-stack">
      <Stepper label={t("agent.pick")} current={step} steps={steps.map(([label]) => label)} />
      <div className="guide-step" key={step}>
        <h3 className="guide-step__title">{steps[step][0]}</h3>
        {steps[step][1]}
      </div>
      {!agent.mcpUrl ? <p className="note"><Icon name="bang" /><span>{t("agent.noUrl")}</span></p> : null}
    </div>
  </Sheet>;
}

/** Account > AI agents: turn access on, pick your app, follow three short steps. */
export function AgentSetup() {
  const { t } = useI18n();
  const { reload } = useSession();
  const toast = useToast();
  const [confirmEl, confirm] = useConfirm();
  const [agent, setAgent] = useState(null);
  const [fresh, setFresh] = useState(null); // the key, shown once
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [client, setClient] = useState(null);

  const load = () => api("/api/me/agent").then(setAgent).catch((failure) => setError(failure.code ?? "unknown"));
  useEffect(() => { load(); }, []);

  async function act(path, body, after) {
    setBusy(true);
    setError(null);
    try { after(await api(path, { body })); await load(); await reload(); return true; }
    catch (failure) { setError(failure.code ?? "unknown"); return false; }
    finally { setBusy(false); }
  }
  const createKey = async () => {
    if (agent.key && !(await confirm({ title: t("agent.rotate"), body: t("agent.rotateConfirm"), confirm: t("agent.rotate") }))) return;
    act("/api/me/agent/key", {}, (r) => setFresh(r.key));
  };
  const revokeKey = async () => {
    if (!(await confirm({ title: t("agent.revoke"), body: t("agent.revokeConfirm"), confirm: t("agent.revoke"), danger: true }))) return;
    act("/api/me/agent/revoke", {}, () => setFresh(null));
  };
  const head = <>
    <BackLink to="/app/account">{t("home.account")}</BackLink>
    <PageHeader id="agent-title" title={t("agent.title")} lead={t("agent.lead")} />
  </>;
  if (!agent) return <div className="view view--narrow">{head}{error ? <ErrorNote code={error} /> : <Skeleton card lines={3} />}</div>;

  const { role, recruiter } = agent;
  const keyBox = <KeyBox agent={agent} fresh={fresh} busy={busy} onCreate={createKey} onRevoke={revokeKey} />;
  return <div className="view view--narrow">
    {head}
    {!role ? <SectionCard title={t("agent.optinTitle")}>
      <ul className="benefits">
        {["b1", "b2", "b3"].map((item) => <li key={item}><Icon name={{ b1: "search", b2: "stellar", b3: "lock" }[item]} /><span>{t(`agent.${item}`)}</span></li>)}
      </ul>
      <p className="gm-small">{t("agent.none")}</p>
      <div className="form__actions"><button type="button" className="gm-btn gm-btn--primary" disabled={busy}
        onClick={() => act("/api/profile/recruiter", { enabled: true }, () => toast(t("agent.enabled")))}><Icon name="bot" />{t("agent.enableRecruiter")}</button></div>
    </SectionCard> : <>
      <p className="note note--info"><Icon name="eye" /><span>{t(`agent.scope.${role}`)}</span></p>
      <section className="block" aria-labelledby="pick-title">
        <div className="block__head"><h2 id="pick-title" className="block__title">{t("agent.pick")}</h2></div>
        <ListGroup label={t("agent.pick")}>
          {CLIENTS.map(([key, icon]) => <ListRow key={key} icon={icon} title={t(`agent.tabs.${key}`)} meta={t(`agent.clientD.${key}`)} onClick={() => setClient(key)} />)}
        </ListGroup>
      </section>
      <Disclosure label={t("agent.keyManage")}>{keyBox}</Disclosure>
      {recruiter && role === "recruiter" ? <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm agent__off" disabled={busy}
        onClick={async () => { if (await confirm({ title: t("agent.disableRecruiter"), body: t("agent.disableConfirm"), confirm: t("agent.disableShort"), danger: true })) act("/api/profile/recruiter", { enabled: false }, () => setFresh(null)); }}>{t("agent.disableRecruiter")}</button> : null}
      {client ? <AgentGuide client={client} onClose={() => setClient(null)} agent={agent} keyBox={keyBox} fresh={fresh} /> : null}
    </>}
    <ErrorNote code={error} />
    {confirmEl}
  </div>;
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
      <Link className="gm-btn gm-btn--secondary" to="/app/account/agents">{t("connect.goSettings")}</Link>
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
