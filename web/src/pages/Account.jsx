import React, { useState } from "react";
import { Avatar, CopyButton, ErrorNote, Icon, PageHeader, explorer, shortAddress } from "../ui.jsx";
import { BackLink, Help, ListGroup, ListRow, SectionCard, Stepper, useToast } from "../kit.jsx";
import { AgentSetup } from "./Agents.jsx";
import { Link, navigate } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

/* Account is a hub: one row per topic, each opening its own small page.
   /app/account → profile · wallet · agents · organizer                     */

/** The public-profile switch, named for the setting (not its state). Shared with the share sheet. */
export function PrivacySwitch({ profile }) {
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
  return <div className="stack">
    <label className="gm-switch switch-row">
      <span className="gm-switch__text">{t("home.privacyLabel")}<small>{on ? t("home.privacyOn") : t("home.privacyOff")}</small></span>
      <input type="checkbox" checked={on} disabled={busy} onChange={toggle} />
    </label>
    <ErrorNote code={error} />
  </div>;
}

function Hub() {
  const { t } = useI18n();
  const { data, signOut } = useSession();
  const { user, profile } = data;
  const role = profile.recruiter && profile.role === "learner" ? t("app.role.recruiter") : t(`app.role.${profile.role}`);
  const agentOn = profile.role !== "learner" || profile.recruiter;
  return <div className="view view--narrow">
    <PageHeader id="account-title" title={t("home.account")} />
    <div className="whoami">
      <Avatar name={user.name} size="lg" />
      <div className="whoami__text">
        <b>{user.name}</b>
        <span className="gm-small">{profile.username ? `@${profile.username}` : t("home.noUsername")} · {role}</span>
      </div>
    </div>
    <ListGroup label={t("home.account")}>
      <ListRow to="/app/account/profile" icon="eye" title={t("account.profile")}
        meta={!profile.username ? t("account.profileNone") : profile.shareToken ? t("account.profilePublic", { name: profile.username }) : t("account.profilePrivate")} />
      {profile.role === "moderator" ? null : <ListRow to="/app/account/wallet" icon="lock" title={t("home.wallet")}
        meta={profile.address ? t("account.walletLinked", { address: shortAddress(profile.address) }) : t("home.walletNone")} />}
      <ListRow to="/app/account/agents" icon="bot" title={t("agent.title")}
        meta={agentOn ? t("account.agentsOn", { role: t(`agent.role.${profile.role === "learner" ? "recruiter" : profile.role}`) }) : t("account.agentsOff")} />
      {profile.role === "learner" ? <ListRow to="/app/account/organizer" icon="calendar" title={t("home.organizer")}
        meta={profile.organizerStatus === "pending" ? t("home.inReview") : t("account.organizerD")} /> : null}
    </ListGroup>
    <button type="button" className="gm-btn gm-btn--soft account-signout" onClick={async () => { await signOut(); navigate("/"); }}><Icon name="logout" />{t("nav.signout")}</button>
  </div>;
}

function ProfilePage() {
  const { t } = useI18n();
  const { data } = useSession();
  const { profile } = data;
  const link = profile.username ? `${location.origin}/v/${profile.username}` : null;
  return <div className="view view--narrow">
    <BackLink to="/app/account">{t("home.account")}</BackLink>
    <PageHeader id="profile-title" title={t("account.profile")} lead={t("home.privacyLead")} />
    {profile.username ? <>
      <PrivacySwitch profile={profile} />
      <SectionCard title={t("home.publicLink")} lead={profile.shareToken ? t("account.linkLead") : t("share.privateD")}>
        <div className="field-box">
          <span className="gm-addr field-box__value">{link}</span>
        </div>
        {profile.shareToken ? <div className="form__actions">
          <CopyButton text={link} label={t("passport.copyLink")} icon="link" className="gm-btn gm-btn--soft gm-btn--sm" />
          <Link className="gm-btn gm-btn--soft gm-btn--sm" to={`/v/${profile.username}`}><Icon name="eye" />{t("home.privacyLink")}</Link>
        </div> : null}
      </SectionCard>
      <p className="gm-small">{t("account.usernameFixed")}</p>
    </> : <SectionCard title={t("home.usernameTitle")} lead={t("home.usernameLead")}>
      <div className="form__actions"><Link className="gm-btn gm-btn--primary" to="/app/setup">{t("home.finishSetup")}</Link></div>
    </SectionCard>}
  </div>;
}

function WalletPage() {
  const { t } = useI18n();
  const { data } = useSession();
  const { profile, chainNetwork } = data;
  return <div className="view view--narrow">
    <BackLink to="/app/account">{t("home.account")}</BackLink>
    <PageHeader id="wallet-title" title={t("home.wallet")} lead={t("account.walletLead")} />
    {profile.address ? <SectionCard>
      <div className="wallet-state"><span className="wallet-state__seal" aria-hidden="true"><Icon name="stellar" className="" /></span><b>{t("home.walletLinked")}</b></div>
      <div className="field-box">
        <span className="gm-label">{t("validate.wallet")}</span>
        <span className="gm-addr field-box__value">{profile.address}</span>
      </div>
      <div className="form__actions">
        <CopyButton text={profile.address} className="gm-btn gm-btn--soft gm-btn--sm" />
        <a className="gm-btn gm-btn--soft gm-btn--sm" href={explorer(chainNetwork, "account", profile.address)} target="_blank" rel="noreferrer noopener">Stellar Expert<Icon name="external" /></a>
      </div>
      <p className="note"><Icon name="lock" /><span>{t("home.walletForever")}</span></p>
    </SectionCard> : <SectionCard title={t("home.walletNone")} lead={t("home.walletWhy")}>
      <Help term="wallet" />
      <div className="form__actions"><Link className="gm-btn gm-btn--primary" to="/app/setup">{t("home.codeNoWalletCta")}</Link></div>
    </SectionCard>}
  </div>;
}

function OrganizerPage() {
  const { t } = useI18n();
  const { data, reload } = useSession();
  const toast = useToast();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const status = data.profile.organizerStatus;
  async function send(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api("/api/organizer/request", { body: { name: String(form.get("name")), link: String(form.get("link")), note: String(form.get("note")) } });
      await reload();
      toast(t("request.sent"));
    } catch (failure) { setError(failure.code ?? "unknown"); setBusy(false); }
  }
  return <div className="view view--narrow">
    <BackLink to="/app/account">{t("home.account")}</BackLink>
    {status === "pending" ? <>
      <PageHeader id="org-title" title={t("home.pending")} lead={t("home.pendingD")} />
      <Stepper label={t("home.pending")} current={1} steps={[t("request.s1"), t("request.s2"), t("request.s3")]} />
    </> : <>
      <PageHeader id="org-title" title={t("request.title")} lead={t("request.lead")} />
      <SectionCard>
        <form className="form" onSubmit={send}>
          <label className="gm-field"><span className="gm-field__label">{t("request.org")}</span>
            <input className="gm-input" name="name" required maxLength={100} /></label>
          <label className="gm-field"><span className="gm-field__label">{t("request.link")}</span>
            <input className="gm-input" name="link" maxLength={200} inputMode="url" placeholder="https://" /></label>
          <label className="gm-field"><span className="gm-field__label">{t("request.note")}</span>
            <textarea className="gm-textarea" name="note" maxLength={1000} /></label>
          <ErrorNote code={error} />
          <div className="form__actions"><button className="gm-btn gm-btn--primary" disabled={busy}>{busy ? t("auth.working") : t("request.send")}</button></div>
        </form>
      </SectionCard>
    </>}
  </div>;
}

export function AccountView({ section }) {
  const { data } = useSession();
  const role = data.profile.role;
  // Old links: /app/settings#agent → the agents page
  if (!section && location.hash === "#agent") { queueMicrotask(() => navigate("/app/account/agents", { replace: true })); return null; }
  if (section === "profile") return <ProfilePage />;
  if (section === "wallet" && role !== "moderator") return <WalletPage />;
  if (section === "agents") return <AgentSetup />;
  if (section === "organizer" && role === "learner") return <OrganizerPage />;
  if (section) { queueMicrotask(() => navigate("/app/account", { replace: true })); return null; }
  return <Hub />;
}
