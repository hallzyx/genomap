import React, { useEffect, useState } from "react";
import { Avatar, CopyButton, Empty, ErrorNote, Icon, PageHeader, Skeleton, groupCode } from "../ui.jsx";
import { BackLink, ListGroup, ListRow, SectionCard, Sheet, Stepper } from "../kit.jsx";
import { MarkRow, MarkSheet, Passport, TrailFacts, VerifyReport, trailStats } from "../marks.jsx";
import { WalletCeremony } from "./Ceremony.jsx";
import { EventDetail, OrganizerCheckin, OrganizerEvents } from "./Organizer.jsx";
import { Moderator } from "./Moderator.jsx";
import { AccountView, PrivacySwitch } from "./Account.jsx";
import { BuilderPerks, ManagePerks, PerkComposer, perkState, usePerks } from "./Perks.jsx";
import { SearchBar } from "./Validate.jsx";
import { Link, navigate, usePath } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

/* The signed-in app. Few destinations per role; everything else is one level down
   (a sub-page, a sheet or a step), never stacked on the same screen.
   builder:   Home · Trail · Code · Perks · Account      (+ /app/setup, /app/account/*)
   organizer: Check-in · Events · Perks · Trail · Account (+ /app/events/:id, /app/perks/new, /app/code)
   moderator: Requests · Perks · Account                                                        */

const NAV = {
  learner: [["", "home", "home"], ["trail", "trail", "trail"], ["code", "code", "qr"], ["perks", "perks", "gift"], ["account", "account", "user"]],
  organizer: [["", "checkin", "scan"], ["events", "events", "calendar"], ["perks", "perks", "gift"], ["trail", "trail", "trail"], ["account", "account", "user"]],
  moderator: [["", "requests", "shield"], ["perks", "perks", "gift"], ["account", "account", "user"]],
};

const mineOf = (credentials) => credentials.filter((credential) => !credential.canAnchor);
const setupStepOf = (profile, marks) => (!profile.username ? 0 : !profile.address ? 1 : !marks ? 2 : 3);

/* ---------- Setup: one step per screen ---------- */

function UsernameStep() {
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
      await api("/api/profile/username", { body: { username: value.trim() } });
      await reload();
    } catch (failure) {
      setError(failure.code ?? "unknown");
      setBusy(false);
    }
  }
  const preview = value.trim().toLowerCase() || t("home.usernamePlaceholder");
  return <SectionCard title={t("home.usernameTitle")} lead={t("home.usernameLead")}>
    <form className="form" onSubmit={save}>
      <label className={`gm-field${error ? " gm-field--error" : ""}`}>
        <span className="gm-field__label">{t("home.usernameLabel")}</span>
        <span className="affix-input">
          <span className="affix-input__prefix" aria-hidden="true">@</span>
          <input className="gm-input gm-input--mono" name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" autoComplete="off" autoCapitalize="none" spellCheck="false"
            value={value} onChange={(change) => setValue(change.target.value)} data-autofocus />
        </span>
        <span className="gm-field__hint">{t("home.usernameHint")}</span>
      </label>
      <p className="url-preview" aria-live="polite"><Icon name="link" /><span>{location.host}/v/<b>{preview}</b></span></p>
      <ErrorNote code={error} />
      <div className="form__actions"><button className="gm-btn gm-btn--primary" disabled={busy}>{busy ? t("auth.working") : t("home.usernameSave")}</button></div>
    </form>
  </SectionCard>;
}

function FirstMarkStep() {
  const { t } = useI18n();
  return <SectionCard title={t("home.firstTitle")} lead={t("home.emptyD")}>
    <div className="form__actions"><Link className="gm-btn gm-btn--primary" to="/app/code"><Icon name="qr" />{t("home.codeShow")}</Link></div>
  </SectionCard>;
}

function SetupView() {
  const { t } = useI18n();
  const { data } = useSession();
  const step = setupStepOf(data.profile, mineOf(data.credentials).length);
  return <div className="view view--narrow">
    <BackLink to="/app">{t("app.tabs.home")}</BackLink>
    <PageHeader id="setup-title" kicker={step < 3 ? t("home.stepOf", { n: step + 1, total: 3 }) : null} title={t("home.setup")} lead={step < 3 ? t("home.setupLead") : null} />
    <Stepper label={t("home.setup")} current={step} steps={[t("home.step1"), t("home.step2"), t("home.step3")]} />
    {step === 0 ? <UsernameStep /> : step === 1 ? <WalletCeremony /> : step === 2 ? <FirstMarkStep />
      : <Empty icon="check" title={t("home.allSet")} action={<Link className="gm-btn gm-btn--primary" to="/app">{t("home.toHome")}</Link>}>{t("home.allSetD")}</Empty>}
  </div>;
}

/* ---------- Home: one next step and a small snapshot ---------- */

function Spotlight({ kicker, title, children, action, secondary, icon = "trail", tone = "" }) {
  return <section className={`spotlight${tone ? ` spotlight--${tone}` : ""}`} aria-labelledby="spot-title">
    <span className="spotlight__icon" aria-hidden="true"><Icon name={icon} /></span>
    <div className="spotlight__text">
      {kicker ? <span className="spotlight__kicker">{kicker}</span> : null}
      <h2 id="spot-title" className="spotlight__title">{title}</h2>
      {children ? <p className="spotlight__body">{children}</p> : null}
    </div>
    <div className="spotlight__actions">{action}{secondary ?? null}</div>
  </section>;
}

function NextStep({ profile, marks }) {
  const { t } = useI18n();
  const [{ perks }] = usePerks("/api/perks");
  const step = setupStepOf(profile, marks.length);
  if (step < 2) {
    return <Spotlight icon={step === 0 ? "user" : "lock"} kicker={t("home.stepOf", { n: step + 1, total: 3 })} title={t(step === 0 ? "home.usernameTitle" : "home.walletStepTitle")}
      action={<Link className="gm-btn gm-btn--primary" to="/app/setup">{t("home.continueSetup")}<Icon name="arrow" className="icon gm-btn__arrow" /></Link>}
      secondary={<Link className="gm-link gm-small" to="/app/code">{t("home.atEvent")}</Link>}>
      {t(step === 0 ? "home.usernameWhy" : "home.walletWhy")}
    </Spotlight>;
  }
  const unlocked = perks.find((perk) => perkState(perk) === "unlocked");
  if (unlocked) {
    return <Spotlight icon="sparkle" tone="perk" kicker={t("home.perkKicker")} title={unlocked.title}
      action={<Link className="gm-btn gm-btn--primary" to={`/app/perks?open=${unlocked.id}`}>{t("home.perkSee")}</Link>}>
      {t("home.perkBy", { org: unlocked.organizer })}
    </Spotlight>;
  }
  return <Spotlight icon="qr" kicker={marks.length ? t("home.nextKicker") : t("home.stepOf", { n: 3, total: 3 })} title={marks.length ? t("home.nextTitle") : t("home.firstTitle")}
    action={<Link className="gm-btn gm-btn--primary" to="/app/code"><Icon name="qr" />{t("home.codeShow")}</Link>}>
    {marks.length ? t("home.nextBody") : t("home.emptyD")}
  </Spotlight>;
}

function RecruiterHome({ profile, marks }) {
  const { t } = useI18n();
  const step = setupStepOf(profile, marks.length);
  return <>
    <section className="spotlight spotlight--search" aria-labelledby="look-title">
      <div className="spotlight__text">
        <span className="spotlight__kicker">{t("recruiter.kicker")}</span>
        <h2 id="look-title" className="spotlight__title">{t("validate.title")}</h2>
        <p className="spotlight__body">{t("recruiter.lead")}</p>
      </div>
      <SearchBar />
    </section>
    <ListGroup label={t("home.more")}>
      <ListRow to="/app/account/agents" icon="bot" title={t("recruiter.connect")} meta={t("recruiter.connectD")} />
      <ListRow to={step < 3 ? "/app/setup" : "/app/trail"} icon="trail" title={t("recruiter.ownTrail")}
        meta={step < 3 ? t("home.stepOf", { n: step + 1, total: 3 }) : t("home.marks", { n: marks.length })} />
    </ListGroup>
  </>;
}

function HomeView() {
  const { t } = useI18n();
  const { data } = useSession();
  const { user, profile, credentials, chainNetwork } = data;
  const marks = mineOf(credentials);
  const [open, setOpen] = useState(null);
  const first = user.name.split(" ")[0];
  if (profile.recruiter) {
    return <div className="view view--narrow">
      <PageHeader id="home-title" kicker={t("home.hello", { name: first })} title={t("recruiter.homeTitle")} />
      <RecruiterHome profile={profile} marks={marks} />
    </div>;
  }
  return <div className="view view--narrow">
    <PageHeader id="home-title" kicker={t("home.hello", { name: first })}
      title={marks.length ? t("home.marks", { n: marks.length }) : t("home.noMarks")} />
    {marks.length ? <TrailFacts marks={marks} /> : null}
    <NextStep profile={profile} marks={marks} />
    {marks.length ? <section className="block" aria-labelledby="latest-title">
      <div className="block__head">
        <h2 id="latest-title" className="block__title">{t("home.latest")}</h2>
        <Link className="gm-link gm-small" to="/app/trail">{t("home.seeTrail")}</Link>
      </div>
      <MarkRow mark={marks[0]} onOpen={setOpen} />
      <MarkSheet mark={open} network={chainNetwork} onClose={() => setOpen(null)} />
    </section> : null}
  </div>;
}

/* ---------- Trail: the passport, with share and check one tap away ---------- */

export function ShareSheet({ open, onClose, profile }) {
  const { t } = useI18n();
  const link = profile.username ? `${location.origin}/v/${profile.username}` : null;
  return <Sheet open={open} onClose={onClose} kind="dialog" title={t("share.title")}>
    <div className="sheet-stack">
      {!profile.username ? <>
        <p className="sheet__text">{t("share.needsName")}</p>
        <Link className="gm-btn gm-btn--primary" to="/app/setup" onClick={onClose}>{t("home.finishSetup")}</Link>
      </> : <>
        <PrivacySwitch profile={profile} />
        {profile.shareToken ? <>
          <div className="field-box">
            <span className="gm-label">{t("home.publicLink")}</span>
            <span className="gm-addr field-box__value">{link}</span>
          </div>
          <div className="form__actions">
            <CopyButton text={link} label={t("passport.copyLink")} icon="link" className="gm-btn gm-btn--primary" />
            <Link className="gm-btn gm-btn--soft" to={`/v/${profile.username}`} onClick={onClose}><Icon name="eye" />{t("passport.viewPublic")}</Link>
          </div>
        </> : <p className="gm-small">{t("share.privateD")}</p>}
      </>}
    </div>
  </Sheet>;
}

function VerifySheet({ open, onClose, marks }) {
  const { t } = useI18n();
  const [state, setState] = useState({ busy: false, report: null, error: null });
  async function run() {
    setState({ busy: true, report: null, error: null });
    try { setState({ busy: false, report: await api("/api/me/verify"), error: null }); }
    catch (failure) { setState({ busy: false, report: null, error: failure.code ?? "unknown" }); }
  }
  useEffect(() => { if (open) run(); }, [open]);
  return <Sheet open={open} onClose={onClose} title={t("verify.title")} kicker={t("home.verify")}>
    {state.busy && !state.report ? <div className="sheet-stack" role="status"><p className="sheet__text">{t("verify.checking")}</p><Skeleton lines={4} /></div>
      : <VerifyReport {...state} marks={marks} onAgain={run} />}
  </Sheet>;
}

function TrailView() {
  const { t } = useI18n();
  const { data } = useSession();
  const { profile, credentials, chainEnabled, chainNetwork } = data;
  const marks = mineOf(credentials);
  const [sheet, setSheet] = useState(null); // "share" | "verify"
  const ready = profile.username && profile.address;
  const isOrganizer = profile.role === "organizer";
  const stats = trailStats(marks);
  return <div className="view view--narrow">
    <PageHeader id="trail-title" title={t("home.trail")}
      lead={marks.length ? <TrailFacts marks={marks} /> : null}
      actions={<>
        {isOrganizer ? <Link className="gm-btn gm-btn--soft gm-btn--sm" to="/app/code"><Icon name="qr" />{t("app.tabs.code")}</Link> : null}
        {profile.username ? <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={() => setSheet("share")}><Icon name="share" />{t("share.cta")}</button> : null}
        {ready && chainEnabled && stats.total ? <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={() => setSheet("verify")}><Icon name="stellar" />{t("home.verifyShort")}</button> : null}
      </>} />
    <Passport marks={marks} network={chainNetwork} titleId="trail-title"
      empty={<Empty title={t("home.empty")} action={ready
        ? <Link className="gm-btn gm-btn--primary" to="/app/code"><Icon name="qr" />{t("home.codeShow")}</Link>
        : <Link className="gm-btn gm-btn--primary" to="/app/setup">{t("home.finishSetup")}</Link>}>{t("home.emptyD")}</Empty>} />
    <ShareSheet open={sheet === "share"} onClose={() => setSheet(null)} profile={profile} />
    <VerifySheet open={sheet === "verify"} onClose={() => setSheet(null)} marks={marks} />
  </div>;
}

/* ---------- Check-in code: a focused screen with one thing on it ---------- */

function CodeView() {
  const { t } = useI18n();
  const { data } = useSession();
  const { user, profile } = data;
  const code = groupCode(profile.code);
  return <div className="view view--narrow view--center">
    <PageHeader id="code-title" title={t("home.codeTitle")} lead={t("home.codeLead")} />
    <section className="ticket" aria-labelledby="code-title">
      <div className="ticket__top">
        <span className="ticket__who"><Avatar name={user.name} size="sm" /><span><b>{user.name}</b>{profile.username ? <span className="gm-small">@{profile.username}</span> : null}</span></span>
      </div>
      <div className="ticket__qr"><img src="/api/me/qr.svg" alt={t("home.codeScan")} width="220" height="220" /></div>
      <div className="ticket__perf" aria-hidden="true" />
      <div className="ticket__bottom">
        <b className="gm-mono code-text">{profile.username ? `@${profile.username}` : code}</b>
        <CopyButton text={profile.username ? `@${profile.username}` : code} className="gm-btn gm-btn--soft gm-btn--sm" />
      </div>
    </section>
    <p className="gm-small center-note">{t("home.codeSame")}</p>
    {!profile.username ? <p className="note note--info"><Icon name="lock" /><span>{t("home.codeNoUsername")} <Link className="gm-link" to="/app/account">{t("home.codeNoUsernameCta")}</Link></span></p> : null}
    {!profile.address ? <p className="note note--info"><Icon name="lock" /><span>{t("home.codeNoWallet")} <Link className="gm-link" to="/app/setup">{t("home.codeNoWalletCta")}</Link></span></p> : null}
  </div>;
}

/* ---------- Frame: who you are, where you are, where you can go ---------- */

function SideNav({ nav, active, data, onSignOut }) {
  const { t } = useI18n();
  const { user, profile, requests } = data;
  const role = profile.recruiter && profile.role === "learner" ? t("app.role.recruiter") : t(`app.role.${profile.role}`);
  return <aside className="side" aria-label={t("app.nav")}>
    <div className="side__id">
      <Avatar name={user.name} size="md" />
      <div className="side__who">
        <b>{user.name}</b>
        <span className="side__role">{profile.username ? `@${profile.username} · ` : ""}{role}</span>
      </div>
    </div>
    <nav className="side__nav" aria-label={t("app.nav")}>
      {nav.map(([slug, key, icon]) => {
        const on = active === slug;
        const count = key === "requests" ? requests.length : null;
        return <Link key={key} to={slug ? `/app/${slug}` : "/app"} className={`side__link${on ? " is-on" : ""}`} aria-current={on ? "page" : undefined}>
          <Icon name={icon} /><span>{t(`app.tabs.${key}`)}</span>{count ? <span className="side__count">{count}</span> : null}
        </Link>;
      })}
    </nav>
    <div className="side__foot">
      <button type="button" className="side__link side__link--quiet" onClick={onSignOut}><Icon name="logout" /><span>{t("nav.signout")}</span></button>
    </div>
  </aside>;
}

function TabBar({ nav, active, data }) {
  const { t } = useI18n();
  return <nav className="tabbar" aria-label={t("app.nav")}>
    {nav.map(([slug, key, icon]) => {
      const on = active === slug;
      const count = key === "requests" ? data.requests.length : null;
      return <Link key={key} to={slug ? `/app/${slug}` : "/app"} className={`tabbar__item${on ? " is-on" : ""}`} aria-current={on ? "page" : undefined}>
        <span className="tabbar__icon"><Icon name={icon} />{count ? <span className="tabbar__count">{count}</span> : null}</span><span>{t(`app.short.${key}`)}</span>
      </Link>;
    })}
  </nav>;
}

function AppShell({ children, data, nav, active, onSignOut }) {
  useEffect(() => {
    document.body.classList.add("has-tabbar");
    return () => document.body.classList.remove("has-tabbar");
  }, []);
  return <>
    <div className="gm-backdrop" aria-hidden="true" />
    <div className="gm-left" aria-hidden="true" />
    <main id="content" className="wrap app" tabIndex={-1}>
      <SideNav nav={nav} active={active} data={data} onSignOut={onSignOut} />
      <div className="app__main">{children}</div>
      <TabBar nav={nav} active={active} data={data} />
    </main>
  </>;
}

function ShellSkeleton() {
  return <main id="content" className="wrap app" tabIndex={-1}>
    <aside className="side"><Skeleton lines={5} /></aside>
    <div className="app__main"><div className="view view--narrow"><Skeleton lines={2} /><Skeleton card lines={4} /></div></div>
  </main>;
}

/** Which view a path opens, per role. Returns null for paths the role can't use. */
function route(role, parts) {
  const [a = "", b] = parts;
  const account = a === "account" || a === "settings";
  if (account) return { active: "account", view: <AccountView section={b ?? ""} /> };
  if (a === "perks") {
    if (role === "moderator") return { active: "perks", view: <ManagePerks moderator /> };
    if (role === "organizer") {
      if (b === "new") return { active: "perks", view: <PerkComposer /> };
      if (b === "available") return { active: "perks", view: <BuilderPerks back /> };
      return { active: "perks", view: <ManagePerks /> };
    }
    return { active: "perks", view: <BuilderPerks /> };
  }
  if (role === "moderator") return a === "" ? { active: "", view: <Moderator /> } : null;
  if (a === "code") return { active: role === "organizer" ? "trail" : "code", view: <CodeView /> };
  if (a === "setup") return { active: role === "organizer" ? "trail" : "", view: <SetupView /> };
  if (a === "trail") return { active: "trail", view: <TrailView /> };
  if (role === "organizer") {
    if (a === "") return { active: "", view: <OrganizerCheckin /> };
    if (a === "events") return { active: "events", view: b ? <EventDetail id={b} /> : <OrganizerEvents /> };
    return null;
  }
  return a === "" ? { active: "", view: <HomeView /> } : null;
}

export function Home() {
  const path = usePath();
  const { loading, data, error, signOut } = useSession();
  if (loading) return <ShellSkeleton />;
  if (!data) {
    if (error) return <main id="content" className="wrap page page--narrow" tabIndex={-1}><ErrorNote code={error} /></main>;
    queueMicrotask(() => navigate("/signin", { replace: true }));
    return <ShellSkeleton />;
  }
  const { role } = data.profile;
  const nav = NAV[role] ?? NAV.learner;
  const parts = path.split("/").slice(2);
  const found = route(role, parts);
  if (!found) queueMicrotask(() => navigate("/app", { replace: true }));
  return <AppShell data={data} nav={nav} active={found?.active ?? ""} onSignOut={async () => { await signOut(); navigate("/"); }}>
    <div className="app__view" key={path}>{found?.view ?? null}</div>
  </AppShell>;
}

