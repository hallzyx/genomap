import React, { useEffect, useState } from "react";
import { Avatar, CopyButton, Empty, ErrorNote, Gloss, Icon, PageHeader, Pill, RoleBadge, Skeleton, explorer, groupCode, shortAddress } from "../ui.jsx";
import { Pass, Passport, TrailStats, VerifyReport } from "../marks.jsx";
import { WalletCeremony } from "./Ceremony.jsx";
import { OrganizerCheckin, OrganizerEvents } from "./Organizer.jsx";
import { Moderator } from "./Moderator.jsx";
import { AgentCard } from "./Agents.jsx";
import { BuilderPerks, ManagePerks, PerksTeaser } from "./Perks.jsx";
import { SearchBar } from "./Validate.jsx";
import { Link, navigate, usePath } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

/* The signed-in app is split into small views, one job each:
   builder:   /app (home)  /app/trail  /app/perks  /app/code  /app/settings
   organizer: /app (check-in)  /app/events  /app/perks  /app/trail  /app/settings  (+ /app/code)
   moderator: /app (requests)  /app/perks  /app/settings                                     */

const TABS = {
  learner: [["", "home", "home"], ["trail", "trail", "trail"], ["perks", "perks", "gift"], ["code", "code", "qr"], ["settings", "settings", "user"]],
  organizer: [["", "checkin", "scan"], ["events", "events", "calendar"], ["perks", "perks", "gift"], ["trail", "trail", "trail"], ["settings", "settings", "user"]],
  moderator: [["", "requests", "shield"], ["perks", "perks", "gift"], ["settings", "settings", "user"]],
};

/* ---------- Setup (username, then the wallet ceremony) ---------- */

function UsernameCard() {
  const { t } = useI18n();
  const { reload } = useSession();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState("");
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/profile/username", { body: { username: String(new FormData(event.currentTarget).get("username")) } });
      await reload();
    } catch (failure) {
      setError(failure.code ?? "unknown");
      setBusy(false);
    }
  }
  const preview = value.trim().toLowerCase() || t("home.usernamePlaceholder");
  return <section className="gm-card setup-card" aria-labelledby="username-title">
    <div className="setup-card__head">
      <span className="setup-card__icon"><Icon name="user" /></span>
      <div className="stack stack--tight">
        <h2 id="username-title" className="card-title">{t("home.usernameTitle")}</h2>
        <p className="gm-body">{t("home.usernameLead")}</p>
      </div>
    </div>
    <form className="card-stack" onSubmit={save}>
      <label className={`gm-field${error ? " gm-field--error" : ""}`}>
        <span className="gm-field__label">{t("home.usernameLabel")}</span>
        <span className="affix-input">
          <span className="affix-input__prefix" aria-hidden="true">@</span>
          <input className="gm-input gm-input--mono" name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" autoComplete="off" autoCapitalize="none" spellCheck="false"
            value={value} onChange={(change) => setValue(change.target.value)} />
        </span>
        <span className="gm-field__hint">{t("home.usernameHint")}</span>
      </label>
      <p className="url-preview" aria-live="polite"><Icon name="link" /><span>{location.host}/v/<b>{preview}</b></span></p>
      <ErrorNote code={error} />
      <button className="gm-btn gm-btn--primary gm-btn--lg" disabled={busy}>{busy ? t("auth.working") : t("home.usernameSave")}</button>
    </form>
  </section>;
}

/** Next steps: username → wallet → first mark. Each step shows as done, current or waiting. */
function Setup({ profile, marks }) {
  const { t } = useI18n();
  const steps = [
    { key: "step1", done: Boolean(profile.username), d: "step1d" },
    { key: "step2", done: Boolean(profile.address), d: "step2d" },
    { key: "step3", done: marks > 0, d: "step3d" },
  ];
  const current = steps.findIndex((step) => !step.done);
  if (current === -1) return null;
  const doneCount = steps.filter((step) => step.done).length;
  return <section className="setup" aria-labelledby="setup-title">
    <div className="setup__head">
      <div className="stack stack--tight">
        <span className="gm-label">{t("home.stepOf", { n: current + 1, total: 3 })}</span>
        <h2 id="setup-title" className="section-title">{t("home.setup")}</h2>
        <p className="gm-body">{t("home.setupLead")}</p>
      </div>
      <div className="meter" aria-hidden="true"><span style={{ width: `${(doneCount / 3) * 100}%` }} /></div>
    </div>
    <ol className="steps" aria-label={t("home.setup")}>
      {steps.map((step, index) => {
        const state = step.done ? "done" : index === current ? "current" : "todo";
        return <li key={step.key} className={`steps__item is-${state}`} aria-current={state === "current" ? "step" : undefined}>
          <span className="steps__dot">{step.done ? <Icon name="check" className="" /> : index + 1}</span>
          <span className="steps__text"><b>{t(`home.${step.key}`)}</b><span>{t(`home.${step.d}`)}</span></span>
          <span className="gm-sr">{t(`home.state.${state}`)}</span>
        </li>;
      })}
    </ol>
    {current === 0 ? <UsernameCard /> : current === 1 ? <WalletCeremony /> : <FirstMark />}
  </section>;
}

function FirstMark() {
  const { t } = useI18n();
  return <div className="gm-card first-mark">
    <span className="setup-card__icon"><Icon name="qr" /></span>
    <div className="stack stack--tight">
      <h3 className="card-title">{t("home.firstTitle")}</h3>
      <p className="gm-body">{t("home.emptyD")}</p>
    </div>
    <Link className="gm-btn gm-btn--primary" to="/app/code"><Icon name="qr" />{t("home.codeShow")}</Link>
  </div>;
}

/* ---------- Home (builder dashboard) ---------- */

function CodeShortcut({ profile }) {
  const { t } = useI18n();
  return <Link className="code-shortcut" to="/app/code">
    <span className="code-shortcut__qr"><Icon name="qr" /></span>
    <span className="code-shortcut__text"><span className="gm-label">{t("home.code")}</span><b className="gm-mono">{groupCode(profile.code)}</b></span>
    <Icon name="chevron" className="icon code-shortcut__go" />
  </Link>;
}

function RecruiterPanel() {
  const { t } = useI18n();
  return <section className="panel recruiter-panel" aria-labelledby="recruiter-title">
    <div className="panel__head">
      <span className="setup-card__icon"><Icon name="bot" /></span>
      <div className="stack stack--tight">
        <h2 id="recruiter-title" className="card-title">{t("recruiter.title")}</h2>
        <p className="gm-small">{t("recruiter.lead")}</p>
      </div>
    </div>
    <SearchBar compact />
    <div className="row">
      <Link className="gm-btn gm-btn--secondary gm-btn--sm" to="/app/settings#agent"><Icon name="bot" />{t("recruiter.connect")}</Link>
      <Link className="gm-btn gm-btn--ghost gm-btn--sm" to="/developers">{t("recruiter.api")}<Icon name="arrow" className="icon gm-btn__arrow" /></Link>
    </div>
  </section>;
}

function HomeView() {
  const { t } = useI18n();
  const { data } = useSession();
  const { user, profile, credentials, chainNetwork } = data;
  const mine = credentials.filter((credential) => !credential.canAnchor);
  const needsSetup = !profile.username || !profile.address || !mine.length;
  return <div className="view">
    <PageHeader id="home-title" kicker={t("home.hello", { name: user.name.split(" ")[0] })}
      title={mine.length ? t("home.marks", { n: mine.length }) : t("home.noMarks")}
      actions={profile.username && profile.shareToken ? <Link className="gm-btn gm-btn--secondary gm-btn--sm" to={`/v/${profile.username}`}><Icon name="eye" />{t("home.privacyLink")}</Link> : null} />
    <div className="dash">
      <div className="dash__main">
        {needsSetup ? <Setup profile={profile} marks={mine.length} /> : null}
        {mine.length ? <>
          <TrailStats marks={mine} />
          <section className="view-section" aria-labelledby="recent-title">
            <div className="section-head">
              <h2 id="recent-title" className="section-title">{t("home.recent")}</h2>
              <Link className="gm-link gm-small" to="/app/trail">{t("home.seeTrail")} →</Link>
            </div>
            <ul className="pass-grid pass-grid--2">{mine.slice(0, 4).map((mark, index) => <li key={mark.id} style={{ "--i": index }}><Pass mark={mark} network={chainNetwork} /></li>)}</ul>
          </section>
        </> : null}
      </div>
      <aside className="dash__side" aria-label={t("home.side")}>
        {profile.recruiter ? <RecruiterPanel /> : null}
        <CodeShortcut profile={profile} />
        <PerksTeaser />
      </aside>
    </div>
  </div>;
}

/* ---------- Trail (the passport) ---------- */

function IdentityHero({ user, profile, network, actions }) {
  const { t } = useI18n();
  const link = profile.username ? `${location.origin}/v/${profile.username}` : null;
  return <section className="id-hero gm-topo" aria-labelledby="trail-title">
    <Avatar name={user.name} size="xl" />
    <div className="id-hero__text">
      <span className="gm-label">{t("passport.kicker")}</span>
      <h1 id="trail-title" className="id-hero__name">{user.name}</h1>
      <div className="id-hero__meta">
        {profile.username ? <span className="handle">@{profile.username}</span> : <span className="gm-small">{t("home.noUsername")}</span>}
        {profile.address ? <span className="wallet-chip">
          <Icon name="lock" /><a href={explorer(network, "account", profile.address)} target="_blank" rel="noreferrer noopener" title={profile.address}>{shortAddress(profile.address)}</a>
          <CopyButton text={profile.address} label={t("home.copy")} className="icon-btn" />
        </span> : null}
        {profile.shareToken ? <Pill state="verified">{t("passport.public")}</Pill> : <span className="private-chip"><Icon name="lock" />{t("passport.private")}</span>}
      </div>
    </div>
    <div className="id-hero__actions">
      {link && profile.shareToken ? <>
        <CopyButton text={link} label={t("passport.copyLink")} icon="link" />
        <Link className="gm-btn gm-btn--secondary gm-btn--sm" to={`/v/${profile.username}`}><Icon name="eye" />{t("passport.viewPublic")}</Link>
      </> : null}
      {actions}
    </div>
  </section>;
}

function TrailView() {
  const { t } = useI18n();
  const { data } = useSession();
  const { user, profile, credentials, chainEnabled, chainNetwork } = data;
  const mine = credentials.filter((credential) => !credential.canAnchor);
  const needsSetup = !profile.username || !profile.address;
  const [verify, setVerify] = useState({ busy: false, report: null, error: null });
  async function run() {
    setVerify({ busy: true, report: null, error: null });
    try { setVerify({ busy: false, report: await api("/api/me/verify"), error: null }); }
    catch (failure) { setVerify({ busy: false, report: null, error: failure.code ?? "unknown" }); }
  }
  const canVerify = !needsSetup && chainEnabled && mine.length > 0;
  return <div className="view">
    <IdentityHero user={user} profile={profile} network={chainNetwork}
      actions={canVerify && !verify.report && !verify.error ? <button type="button" className="gm-btn gm-btn--primary gm-btn--sm" onClick={run} disabled={verify.busy}>
        <Icon name="refresh" />{verify.busy ? t("verify.checking") : t("home.verify")}</button> : null} />

    {verify.report || verify.error ? <section className="panel" aria-labelledby="verify-title">
      <h2 id="verify-title" className="section-title">{t("verify.title")}</h2>
      <VerifyReport {...verify} marks={mine} onAgain={run} />
    </section> : null}

    {needsSetup ? <Setup profile={profile} marks={mine.length} /> : null}
    {mine.length ? <TrailStats marks={mine} /> : null}
    {needsSetup && !mine.length ? null : <Passport marks={mine} network={chainNetwork} title={t("home.trail")} titleId="trail-list-title"
      empty={<Empty title={t("home.empty")} action={<Link className="gm-btn gm-btn--primary gm-btn--sm" to="/app/code"><Icon name="qr" />{t("home.codeShow")}</Link>}>{t("home.emptyD")}</Empty>} />}
  </div>;
}

/* ---------- Check-in code (what you show at an event) ---------- */

function CodeView() {
  const { t } = useI18n();
  const { data } = useSession();
  const { user, profile } = data;
  const code = groupCode(profile.code);
  return <div className="view view--narrow">
    <PageHeader id="code-title" title={t("home.codeTitle")} lead={t("home.codeLead")} />
    <section className="ticket" aria-labelledby="code-title">
      <div className="ticket__top">
        <span className="gm-label">Genomap · {t("home.code")}</span>
        <span className="ticket__who"><Avatar name={user.name} size="sm" /><span><b>{user.name}</b>{profile.username ? <span className="gm-small">@{profile.username}</span> : null}</span></span>
      </div>
      <div className="ticket__qr"><img src="/api/me/qr.svg" alt={t("home.codeScan")} width="220" height="220" /></div>
      <div className="ticket__perf" aria-hidden="true" />
      <div className="ticket__bottom">
        <b className="gm-mono code-text">{code}</b>
        <CopyButton text={code} />
        <p className="gm-small">{t("home.codeSame")}</p>
      </div>
    </section>
    {!profile.address ? <div className="gm-banner gm-banner--pending">
      <Icon name="lock" />
      <div className="stack stack--tight">
        <span>{t("home.codeNoWallet")}</span>
        <Link className="gm-link gm-small" to="/app">{t("home.codeNoWalletCta")} →</Link>
      </div>
    </div> : null}
  </div>;
}

/* ---------- Account: identity, wallet, privacy, agents, organizer request ---------- */

function PrivacyCard({ profile }) {
  const { t } = useI18n();
  const { reload } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const on = Boolean(profile.shareToken);
  async function toggle(event) {
    setBusy(true);
    setError(null);
    try {
      await api("/api/profile/share", { body: { enabled: event.target.checked } });
      await reload();
    } catch (failure) { setError(failure.code ?? "unknown"); }
    setBusy(false);
  }
  return <section className="gm-card settings-card" aria-labelledby="privacy-title">
    <SettingsHead icon="eye" id="privacy-title" title={t("home.privacy")} lead={t("home.privacyLead")} />
    <label className="gm-switch switch-row">
      <span className="gm-switch__text">{t("home.privacyLabel")}<small>{on ? t("home.privacyOn") : t("home.privacyOff")}</small></span>
      <input type="checkbox" checked={on} disabled={busy} onChange={toggle} />
    </label>
    {on && profile.username ? <Link className="gm-link gm-small" to={`/v/${profile.username}`}>{t("home.privacyLink")} →</Link> : null}
    <ErrorNote code={error} />
  </section>;
}

function SettingsHead({ icon, id, title, lead, side }) {
  return <div className="settings-head">
    <span className="setup-card__icon"><Icon name={icon} /></span>
    <div className="stack stack--tight">
      <h2 id={id} className="card-title">{title}</h2>
      {lead ? <p className="gm-small">{lead}</p> : null}
    </div>
    {side ?? null}
  </div>;
}

function OrganizerRequestCard({ status }) {
  const { t } = useI18n();
  const { reload } = useSession();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  if (status === "pending") {
    return <section className="gm-card settings-card" aria-labelledby="org-pending-title">
      <SettingsHead icon="calendar" id="org-pending-title" title={t("home.pending")} side={<Pill state="pending">{t("home.inReview")}</Pill>} />
      <ol className="mini-steps">
        <li className="is-done"><Icon name="check" className="" />{t("request.s1")}</li>
        <li className="is-current"><Icon name="clock" className="" />{t("request.s2")}</li>
        <li><Icon name="mail" className="" />{t("request.s3")}</li>
      </ol>
      <p className="gm-small">{t("home.pendingD")}</p>
    </section>;
  }
  async function send(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api("/api/organizer/request", { body: { name: String(form.get("name")), link: String(form.get("link")), note: String(form.get("note")) } });
      await reload();
    } catch (failure) { setError(failure.code ?? "unknown"); setBusy(false); }
  }
  return <section className="gm-card settings-card" aria-labelledby="org-request-title">
    <SettingsHead icon="calendar" id="org-request-title" title={t("home.organizer")} lead={t("home.organizerD")} />
    {!open ? <button type="button" className="gm-btn gm-btn--secondary" onClick={() => setOpen(true)} aria-expanded="false"><Icon name="plus" />{t("home.organizerCta")}</button> :
      <form className="card-stack" onSubmit={send}>
        <p className="gm-small">{t("request.lead")}</p>
        <label className="gm-field"><span className="gm-field__label">{t("request.org")}</span>
          <input className="gm-input" name="name" required maxLength={100} /></label>
        <label className="gm-field"><span className="gm-field__label">{t("request.link")}</span>
          <input className="gm-input" name="link" maxLength={200} inputMode="url" placeholder="https://" /></label>
        <label className="gm-field"><span className="gm-field__label">{t("request.note")}</span>
          <textarea className="gm-textarea" name="note" maxLength={1000} /></label>
        <ErrorNote code={error} />
        <div className="row">
          <button className="gm-btn gm-btn--primary" disabled={busy}>{busy ? t("auth.working") : t("request.send")}</button>
          <button type="button" className="gm-btn gm-btn--ghost" onClick={() => setOpen(false)}>{t("common.cancel")}</button>
        </div>
      </form>}
  </section>;
}

function SettingsView() {
  const { t } = useI18n();
  const { data } = useSession();
  const { user, profile, chainNetwork } = data;
  const link = profile.username ? `${location.host}/v/${profile.username}` : null;
  useEffect(() => {
    if (location.hash === "#agent") document.getElementById("agent")?.scrollIntoView({ block: "start" });
  }, []);
  return <div className="view view--narrow">
    <PageHeader id="settings-title" title={t("home.account")} lead={t("home.accountLead")} />
    <div className="settings">
      <section className="gm-card settings-card" aria-labelledby="identity-title">
        <SettingsHead icon="user" id="identity-title" title={t("home.identity")} />
        <div className="id">
          <Avatar name={user.name} size="lg" />
          <div className="id__text"><b className="id__name">{user.name}</b>
            <span className="handle">{profile.username ? `@${profile.username}` : t("home.noUsername")}</span>
            <RoleBadge role={profile.role} recruiter={profile.recruiter} /></div>
        </div>
        {link ? <div className="field-box">
          <span className="gm-label">{t("home.publicLink")}</span>
          <div className="field-box__row">
            <Link className="gm-addr field-box__value" to={`/v/${profile.username}`}>{link}</Link>
            <CopyButton text={`${location.origin}/v/${profile.username}`} className="icon-btn" />
          </div>
        </div> : <Link className="gm-btn gm-btn--secondary gm-btn--sm" to="/app">{t("home.finishSetup")}</Link>}
      </section>

      {profile.role === "moderator" ? null : <section className="gm-card settings-card" aria-labelledby="wallet-title">
        <SettingsHead icon="lock" id="wallet-title" title={<Gloss term="wallet">{t("home.wallet")}</Gloss>}
          side={profile.address ? <Pill state="onchain">{t("home.walletLinked")}</Pill> : null} />
        {profile.address ? <>
          <div className="field-box">
            <span className="gm-label">{t("validate.wallet")}</span>
            <span className="gm-addr field-box__value">{profile.address}</span>
            <div className="row">
              <CopyButton text={profile.address} />
              <a className="gm-btn gm-btn--ghost gm-btn--sm" href={explorer(chainNetwork, "account", profile.address)} target="_blank" rel="noreferrer noopener">Stellar Expert<Icon name="external" /></a>
            </div>
          </div>
          <p className="gm-permanent"><Icon name="lock" /><span>{t("home.walletForever")}</span></p>
        </> : <>
          <p className="gm-body">{t("home.walletNone")}</p>
          <Link className="gm-btn gm-btn--secondary gm-btn--sm" to="/app">{t("home.codeNoWalletCta")}</Link>
        </>}
      </section>}

      {profile.role === "moderator" ? null : <PrivacyCard profile={profile} />}
      <div id="agent" className="anchor-target"><AgentCard /></div>
      {profile.role === "learner" ? <OrganizerRequestCard status={profile.organizerStatus} /> : null}
    </div>
  </div>;
}

/* ---------- Frame: who you are, where you are, where you can go ---------- */

function SideNav({ tabs, section, data, onSignOut }) {
  const { t } = useI18n();
  const { user, profile, requests } = data;
  return <aside className="side" aria-label={t("app.nav")}>
    <div className="side__id">
      <Avatar name={user.name} size="md" />
      <div className="side__who">
        <b>{user.name}</b>
        <span className="handle">{profile.username ? `@${profile.username}` : t("home.noUsername")}</span>
      </div>
    </div>
    <RoleBadge role={profile.role} recruiter={profile.recruiter} />
    <nav className="side__nav" aria-label={t("app.nav")}>
      {tabs.map(([slug, key, icon]) => {
        const on = section === slug;
        const count = key === "requests" ? requests.length : null;
        return <Link key={key} to={slug ? `/app/${slug}` : "/app"} className={`side__link${on ? " is-on" : ""}`} aria-current={on ? "page" : undefined}>
          <Icon name={icon} /><span>{t(`app.tabs.${key}`)}</span>{count ? <span className="gm-badge">{count}</span> : null}
        </Link>;
      })}
    </nav>
    <div className="side__foot">
      {profile.username && profile.shareToken ? <Link className="side__link side__link--quiet" to={`/v/${profile.username}`}><Icon name="eye" /><span>{t("app.publicProfile")}</span></Link> : null}
      <button type="button" className="side__link side__link--quiet" onClick={onSignOut}><Icon name="logout" /><span>{t("nav.signout")}</span></button>
    </div>
  </aside>;
}

function TabBar({ tabs, section }) {
  const { t } = useI18n();
  return <nav className="tabbar" aria-label={t("app.nav")}>
    {tabs.map(([slug, key, icon]) => {
      const on = section === slug;
      return <Link key={key} to={slug ? `/app/${slug}` : "/app"} className={`tabbar__item${on ? " is-on" : ""}`} aria-current={on ? "page" : undefined}>
        <Icon name={icon} /><span>{t(`app.short.${key}`)}</span>
      </Link>;
    })}
  </nav>;
}

function AppShell({ children, data, section, tabs, onSignOut }) {
  const { t } = useI18n();
  useEffect(() => {
    document.body.classList.add("has-tabbar");
    return () => document.body.classList.remove("has-tabbar");
  }, []);
  const { user, profile } = data;
  return <main id="content" className="wrap app" tabIndex={-1}>
    <SideNav tabs={tabs} section={section} data={data} onSignOut={onSignOut} />
    <div className="app__main">
      <div className="app-strip">
        <Avatar name={user.name} size="sm" />
        <span className="app-strip__who"><b>{user.name}</b><RoleBadge role={profile.role} recruiter={profile.recruiter} /></span>
        <button type="button" className="icon-btn" onClick={onSignOut} aria-label={t("nav.signout")} title={t("nav.signout")}><Icon name="logout" /></button>
      </div>
      {children}
    </div>
    <TabBar tabs={tabs} section={section} />
  </main>;
}

function ShellSkeleton() {
  return <main id="content" className="wrap app" tabIndex={-1}>
    <aside className="side"><Skeleton lines={6} /></aside>
    <div className="app__main"><Skeleton lines={2} /><div className="skeleton-grid"><Skeleton card lines={4} /><Skeleton card lines={4} /></div></div>
  </main>;
}

export function Home() {
  const { t } = useI18n();
  const path = usePath();
  const { loading, data, error, signOut } = useSession();
  if (loading) return <ShellSkeleton />;
  if (!data) {
    if (error) return <main id="content" className="wrap page page--narrow" tabIndex={-1}><ErrorNote code={error} /></main>;
    queueMicrotask(() => navigate("/signin", { replace: true }));
    return <ShellSkeleton />;
  }
  const { role } = data.profile;
  const tabs = TABS[role] ?? TABS.learner;
  const section = path.split("/")[2] ?? "";
  const known = tabs.some(([slug]) => slug === section) || (section === "code" && role !== "moderator");
  const view = !known ? null
    : role === "moderator" ? (section === "settings" ? <SettingsView /> : section === "perks" ? <ManagePerks moderator /> : <Moderator />)
      : section === "code" ? <CodeView />
        : section === "settings" ? <SettingsView />
          : section === "perks" ? (role === "organizer" ? <ManagePerks /> : <BuilderPerks />)
            : role === "organizer" && section === "" ? <OrganizerCheckin />
              : role === "organizer" && section === "events" ? <OrganizerEvents />
                : section === "trail" ? <TrailView />
                  : <HomeView />;
  if (!known) queueMicrotask(() => navigate("/app", { replace: true }));
  return <AppShell data={data} section={section} tabs={tabs} onSignOut={async () => { await signOut(); navigate("/"); }}>
    <div className="app__view" key={section}>{view}</div>
  </AppShell>;
}
