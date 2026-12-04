import React, { useEffect, useMemo, useState } from "react";
import { CopyButton, Empty, ErrorNote, Icon, KIND_ICON, PageHeader, Segmented, Skeleton } from "../ui.jsx";
import { BackLink, ListGroup, ListRow, SectionCard, Sheet, Stepper, useConfirm, useToast } from "../kit.jsx";
import { KINDS } from "../marks.jsx";
import { Link, navigate } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

/* Perks: organizers offer them, builders unlock them from marks they already hold.
   GET /api/perks · POST /api/perks/:id/claim · POST /api/perks · GET /api/organizer/perks · POST /api/perks/:id/archive */

const FORMATS = ["in_person", "online"];
const MAX_RULES = 3;

/** "At least 3 wins at in-person events · on-chain only" */
export function useRuleText() {
  const { t } = useI18n();
  return (rule) => {
    const parts = [t("perks.atLeast"), t(`perks.count.${rule.kind ?? "any"}`, { n: rule.count })];
    if (rule.format) parts.push(t(`perks.at.${rule.format}`));
    return parts.join(" ") + (rule.onChain ? ` · ${t("perks.onChainOnly")}` : "");
  };
}

export const perkState = (perk) => perk.claim ? "claimed"
  : perk.remaining === 0 ? "soldout"
    : perk.eligible ? "unlocked" : "locked";

export const ratio = (perk) => perk.progress.reduce((sum, rule) => sum + Math.min(1, rule.have / rule.count), 0) / Math.max(1, perk.progress.length);

export function usePerks(path) {
  const [state, setState] = useState({ loading: true, perks: [], error: null });
  const load = () => api(path)
    .then(({ perks }) => setState({ loading: false, perks, error: null }))
    .catch((failure) => setState({ loading: false, perks: [], error: failure.code ?? "unknown" }));
  useEffect(() => { load(); }, [path]);
  const replace = (perk) => setState((current) => ({ ...current, perks: current.perks.map((item) => (item.id === perk.id ? { ...item, ...perk } : item)) }));
  return [state, load, replace];
}

function StateChip({ state }) {
  const { t } = useI18n();
  const icon = { locked: "lock", unlocked: "sparkle", claimed: "check", soldout: "x" }[state];
  return <span className={`perk-state perk-state--${state}`}><Icon name={icon} className="icon" />{t(`perks.state.${state}`)}</span>;
}

function RuleRow({ rule }) {
  const text = useRuleText();
  const { t } = useI18n();
  const met = rule.have >= rule.count;
  const pct = Math.min(100, Math.round((rule.have / rule.count) * 100));
  return <li className={`rule${met ? " is-met" : ""}`}>
    <span className="rule__check" aria-hidden="true">{met ? <Icon name="check" className="" /> : <Icon name={KIND_ICON[rule.kind] ?? "trail"} className="" />}</span>
    <span className="rule__text">{text(rule)}</span>
    <span className="rule__count" aria-label={t("perks.progressOf", { have: Math.min(rule.have, rule.count), count: rule.count })}>{Math.min(rule.have, rule.count)}/{rule.count}</span>
    <span className="rule__bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
  </li>;
}

function Spots({ perk }) {
  const { t } = useI18n();
  if (perk.limit == null) return <span className="spots"><Icon name="ticket" />{t("perks.unlimited")}</span>;
  return <span className="spots"><Icon name="ticket" />{t("perks.spotsLeft", { n: perk.remaining, total: perk.limit })}</span>;
}

/** The redemption code, shown as a torn ticket stub. */
function ClaimStub({ claim, fresh }) {
  const { t, date } = useI18n();
  return <div className={`claim-stub${fresh ? " is-fresh" : ""}`} role={fresh ? "status" : undefined}>
    <div className="claim-stub__text">
      <span className="gm-label">{t("perks.code")}</span>
      <b className="claim-stub__code">{claim.code}</b>
      <span className="gm-small">{t("perks.claimedOn", { when: date(claim.claimedAt) })} · {t("perks.showCode")}</span>
    </div>
    <CopyButton text={claim.code} />
  </div>;
}

const blankRule = () => ({ count: 1, kind: "", format: "", onChain: false });

function RuleEditor({ rule, index, onChange, onRemove, canRemove }) {
  const { t, raw } = useI18n();
  const wordFirst = raw("perks.wordFirst") === true; // "3 huellas de staff" vs "3 staff marks"
  const set = (patch) => onChange({ ...rule, ...patch });
  return <fieldset className="rule-editor">
    <legend className="gm-sr">{t("perks.ruleN", { n: index + 1 })}</legend>
    <span className="rule-editor__num" aria-hidden="true">{index + 1}</span>
    <div className="rule-editor__sentence">
      <span>{t("perks.atLeast")}</span>
      <label className="inline-field"><span className="gm-sr">{t("perks.howMany")}</span>
        <input className="gm-input inline-field__num" type="number" min={1} max={100} required value={rule.count}
          onChange={(change) => set({ count: change.target.value === "" ? "" : Math.max(1, Math.min(100, Number(change.target.value))) })} /></label>
      {wordFirst ? <span>{t("perks.marksWord")}</span> : null}
      <label className="inline-field"><span className="gm-sr">{t("perks.whichKind")}</span>
        <select className="gm-select inline-field__select" value={rule.kind} onChange={(change) => set({ kind: change.target.value })}>
          <option value="">{t("perks.kindAny")}</option>
          {KINDS.map((kind) => <option key={kind} value={kind}>{t(`perks.kindOpt.${kind}`)}</option>)}
        </select></label>
      {wordFirst ? null : <span>{t("perks.marksWord")}</span>}
      <label className="inline-field"><span className="gm-sr">{t("perks.whichFormat")}</span>
        <select className="gm-select inline-field__select" value={rule.format} onChange={(change) => set({ format: change.target.value })}>
          <option value="">{t("perks.formatAny")}</option>
          {FORMATS.map((format) => <option key={format} value={format}>{t(`perks.at.${format}`)}</option>)}
        </select></label>
    </div>
    <label className="gm-check rule-editor__chain"><input type="checkbox" checked={rule.onChain} onChange={(change) => set({ onChain: change.target.checked })} /><span>{t("perks.onChainOnlyLabel")}</span></label>
    {canRemove ? <button type="button" className="icon-btn rule-editor__remove" onClick={onRemove} aria-label={t("perks.removeRule", { n: index + 1 })}><Icon name="x" /></button> : null}
  </fieldset>;
}

/** One perk in a list: what it is, who offers it, how close you are. Opens the details sheet. */
function PerkRow({ perk, onOpen }) {
  const { t } = useI18n();
  const state = perkState(perk);
  const met = perk.progress.filter((rule) => rule.have >= rule.count).length;
  return <ListRow onClick={() => onOpen(perk)} tone={state === "unlocked" ? "perk" : ""}
    lead={<span className={`perk-icon perk-icon--${state}`} aria-hidden="true"><Icon name={state === "claimed" ? "ticket" : "gift"} /></span>}
    title={perk.title}
    meta={<span className="perk-meta">{perk.organizer}{state === "locked" ? <> · {t("perks.metN", { have: met, n: perk.progress.length })}</> : null}</span>}
    trailing={<StateChip state={state} />} />;
}

/** Everything about one perk, and the claim. */
function PerkSheet({ perk, onClose, onClaimed }) {
  const { t } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fresh, setFresh] = useState(false);
  useEffect(() => { setError(null); setFresh(false); }, [perk?.id]);
  const state = perk ? perkState(perk) : "locked";
  async function claim() {
    setBusy(true);
    setError(null);
    try {
      const { perk: updated } = await api(`/api/perks/${perk.id}/claim`, { body: {} });
      setFresh(true);
      onClaimed?.(updated);
      toast(t("perks.claimedToast"), updated.title);
    } catch (failure) { setError(failure.code ?? "unknown"); }
    setBusy(false);
  }
  return <Sheet open={Boolean(perk)} onClose={onClose} title={perk?.title ?? ""} kicker={perk?.organizer}
    footer={perk && !perk.claim && state === "unlocked" && !perk.mine ? <button type="button" className="gm-btn gm-btn--primary gm-btn--block" disabled={busy} onClick={claim} data-autofocus>
      <Icon name="sparkle" />{busy ? t("auth.working") : t("perks.claim")}</button> : null}>
    {perk ? <div className="sheet-stack">
      <div className="perk-sheet__state"><StateChip state={state} /><Spots perk={perk} /></div>
      <p className="sheet__text">{perk.description}</p>
      {perk.claim ? <ClaimStub claim={perk.claim} fresh={fresh} /> : null}
      <section className="block" aria-labelledby="req-title">
        <h3 id="req-title" className="block__title">{t("perks.requires")}</h3>
        <ul className="rules">{perk.progress.map((rule, index) => <RuleRow key={index} rule={rule} />)}</ul>
        {!perk.claim ? <p className="gm-small">{perk.mine ? t("perks.yours") : state === "soldout" ? t("perks.soldOutD") : state === "locked" ? t("perks.keepGoing") : t("perks.readyD")}</p> : null}
      </section>
      <ErrorNote code={error} />
    </div> : null}
  </Sheet>;
}

/** Builder: every active perk, unlocked first. Details and the claim live in a sheet. */
export function BuilderPerks({ back = false }) {
  const { t } = useI18n();
  const [{ loading, perks, error }, , replace] = usePerks("/api/perks");
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState(() => new URLSearchParams(location.search).get("open"));
  const counts = useMemo(() => ({
    unlocked: perks.filter((perk) => perkState(perk) === "unlocked").length,
    claimed: perks.filter((perk) => perk.claim).length,
  }), [perks]);
  const sorted = useMemo(() => {
    const order = { unlocked: 0, claimed: 1, locked: 2, soldout: 3 };
    return [...perks].sort((a, b) => order[perkState(a)] - order[perkState(b)] || ratio(b) - ratio(a));
  }, [perks]);
  const shown = filter === "all" ? sorted : sorted.filter((perk) => (filter === "claimed" ? perk.claim : perkState(perk) === "unlocked"));
  const open = perks.find((perk) => perk.id === openId) ?? null;
  const close = () => { setOpenId(null); if (location.search) history.replaceState(null, "", location.pathname); };
  return <div className="view view--narrow">
    {back ? <BackLink to="/app/perks">{t("perks.orgTitle")}</BackLink> : null}
    <PageHeader id="perks-title" title={t("perks.title")} lead={t("perks.lead")} />
    {loading ? <Skeleton card lines={4} />
      : error ? <ErrorNote code={error} />
        : !perks.length ? <Empty icon="gift" title={t("perks.noneTitle")}>{t("perks.noneD")}</Empty>
          : <>
            {counts.unlocked || counts.claimed ? <Segmented label={t("perks.filter")} value={filter} onChange={setFilter} size="sm"
              options={[["all", t("perks.all")], ["unlocked", `${t("perks.state.unlocked")} · ${counts.unlocked}`], ["claimed", `${t("perks.state.claimed")} · ${counts.claimed}`]]} /> : null}
            {shown.length ? <ListGroup label={t("perks.title")}>{shown.map((perk) => <PerkRow key={perk.id} perk={perk} onOpen={(item) => setOpenId(item.id)} />)}</ListGroup>
              : <Empty quiet>{t("perks.filterEmpty")}</Empty>}
          </>}
    <PerkSheet perk={open} onClose={close} onClaimed={replace} />
  </div>;
}

/* ---------- Organizer: offer a perk, step by step ---------- */

/** Offer a perk in three short steps: what it is, who can unlock it, how many spots. */
export function PerkComposer() {
  const { t } = useI18n();
  const toast = useToast();
  const text = useRuleText();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState([blankRule()]);
  const [limited, setLimited] = useState(false);
  const [limit, setLimit] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const clean = rules.map((rule) => ({ count: Number(rule.count) || 1, ...(rule.kind ? { kind: rule.kind } : {}), ...(rule.format ? { format: rule.format } : {}), ...(rule.onChain ? { onChain: true } : {}) }));
  async function publish() {
    setBusy(true);
    setError(null);
    try {
      const { perk } = await api("/api/perks", { body: { title: title.trim(), description: description.trim(), rules: clean, limit: limited ? Number(limit) : null } });
      toast(t("perks.created", { title: perk.title }));
      navigate("/app/perks");
    } catch (failure) { setError(failure.code ?? "unknown"); setBusy(false); }
  }
  function next(event) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    if (step < 2) setStep(step + 1); else publish();
  }
  const labels = [t("perks.stepWhat"), t("perks.stepWho"), t("perks.stepSpots")];
  return <div className="view view--narrow">
    <BackLink to="/app/perks">{t("perks.orgTitle")}</BackLink>
    <PageHeader id="composer-title" title={t("perks.newTitle")} lead={t("perks.newLead")} />
    <Stepper label={t("perks.newTitle")} current={step} steps={labels} />
    <form className="section-card form" onSubmit={next} aria-labelledby="step-title" noValidate={false}>
      <h2 id="step-title" className="section-card__title">{labels[step]}</h2>
      {step === 0 ? <>
        <label className="gm-field"><span className="gm-field__label">{t("perks.fTitle")}</span>
          <input className="gm-input" required maxLength={80} value={title} onChange={(change) => setTitle(change.target.value)} placeholder={t("perks.fTitlePh")} />
          <span className="gm-field__hint counter">{title.length}/80</span></label>
        <label className="gm-field"><span className="gm-field__label">{t("perks.fDesc")}</span>
          <textarea className="gm-textarea" required maxLength={400} value={description} onChange={(change) => setDescription(change.target.value)} placeholder={t("perks.fDescPh")} />
          <span className="gm-field__hint counter">{description.length}/400</span></label>
      </> : step === 1 ? <>
        <p className="gm-small">{t("perks.fRulesHint")}</p>
        <div className="rule-list">{rules.map((rule, index) => <RuleEditor key={index} index={index} rule={rule} canRemove={rules.length > 1}
          onChange={(nextRule) => setRules(rules.map((item, i) => (i === index ? nextRule : item)))} onRemove={() => setRules(rules.filter((_, i) => i !== index))} />)}</div>
        {rules.length < MAX_RULES ? <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm add-rule" onClick={() => setRules([...rules, blankRule()])}><Icon name="plus" />{t("perks.addRule")}</button> : null}
      </> : <>
        <label className="gm-switch switch-row"><span className="gm-switch__text">{t("perks.fLimit")}<small>{limited ? t("perks.fLimitOn") : t("perks.unlimited")}</small></span>
          <input type="checkbox" checked={limited} onChange={(change) => setLimited(change.target.checked)} /></label>
        {limited ? <label className="gm-field"><span className="gm-field__label">{t("perks.fSpots")}</span>
          <input className="gm-input gm-input--mono limit-input" type="number" min={1} max={100000} required value={limit} onChange={(change) => setLimit(change.target.value)} /></label> : null}
        <div className="composer__preview" aria-live="polite">
          <span className="gm-label">{t("perks.preview")}</span>
          <p><b>{title.trim()}</b></p>
          <p className="gm-small">{description.trim()}</p>
          <ul>{clean.map((rule, index) => <li key={index}><Icon name={KIND_ICON[rule.kind] ?? "trail"} />{text(rule)}</li>)}</ul>
          <span className="gm-small">{limited ? t("perks.spotsTotal", { n: Number(limit) || 0 }) : t("perks.unlimited")}</span>
        </div>
      </>}
      <ErrorNote code={error} />
      <div className="form__actions form__actions--split">
        {step > 0 ? <button type="button" className="gm-btn gm-btn--soft" onClick={() => setStep(step - 1)}>{t("common.back")}</button> : <Link className="gm-btn gm-btn--soft" to="/app/perks">{t("common.cancel")}</Link>}
        <button className="gm-btn gm-btn--primary" disabled={busy}>{step < 2 ? t("common.next") : busy ? t("auth.working") : <><Icon name="gift" />{t("perks.publish")}</>}</button>
      </div>
    </form>
  </div>;
}

/** A perk the organizer offers (or, for moderators, any perk): rules, claims, archive. */
function OrgPerkSheet({ perk, onClose, onChanged, moderator }) {
  const { t, date } = useI18n();
  const text = useRuleText();
  const toast = useToast();
  const [confirmEl, confirm] = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const active = perk ? perk.active !== 0 && perk.active !== false : false;
  const claims = perk?.claims ?? null;
  const used = perk ? (claims ? claims.length : perk.limit == null ? null : perk.limit - (perk.remaining ?? 0)) : 0;
  async function archive() {
    if (!(await confirm({ title: t("perks.archiveTitle"), body: t("perks.archiveConfirm", { title: perk.title }), confirm: t("perks.archive"), danger: true }))) return;
    setBusy(true);
    setError(null);
    try { await api(`/api/perks/${perk.id}/archive`, { body: {} }); await onChanged(); toast(t("perks.archivedToast"), perk.title); onClose(); }
    catch (failure) { setError(failure.code ?? "unknown"); }
    setBusy(false);
  }
  return <Sheet open={Boolean(perk)} onClose={onClose} title={perk?.title ?? ""} kicker={moderator ? perk?.organizer : t("perks.createdOn", { when: perk ? date(perk.createdAt) : "" })}
    footer={perk && active ? <button type="button" className="gm-btn gm-btn--soft" disabled={busy} onClick={archive}><Icon name="archive" />{t("perks.archive")}</button> : null}>
    {perk ? <div className="sheet-stack">
      <div className="perk-sheet__state">{active ? <span className="perk-state perk-state--live"><span className="live-dot" />{t("perks.live")}</span> : <span className="perk-state perk-state--archived"><Icon name="archive" className="icon" />{t("perks.archived")}</span>}</div>
      {perk.description ? <p className="sheet__text">{perk.description}</p> : null}
      <section className="block" aria-labelledby="org-req">
        <h3 id="org-req" className="block__title">{t("perks.requires")}</h3>
        <ul className="plain-list">{perk.rules.map((rule, index) => <li key={index}><Icon name={KIND_ICON[rule.kind] ?? "trail"} />{text(rule)}</li>)}</ul>
      </section>
      <section className="block" aria-labelledby="org-claims">
        <h3 id="org-claims" className="block__title">{t("perks.claimsTitle")}</h3>
        <p className="claims-count"><b>{used ?? "—"}</b> {perk.limit == null ? t("perks.claimsUnlimited") : t("perks.claimsOf", { total: perk.limit })}</p>
        {perk.limit != null ? <span className="rule__bar" aria-hidden="true"><span style={{ width: `${Math.min(100, ((used ?? 0) / perk.limit) * 100)}%` }} /></span> : null}
        {claims ? (claims.length ? <table className="table">
          <thead><tr><th scope="col">{t("perks.colName")}</th><th scope="col">{t("perks.code")}</th><th scope="col">{t("perks.colWhen")}</th></tr></thead>
          <tbody>{claims.map((claim) => <tr key={claim.code}><td>{claim.name}</td><td className="pass__mono">{claim.code}</td><td>{date(claim.claimedAt)}</td></tr>)}</tbody>
        </table> : <p className="gm-small">{t("perks.noClaims")}</p>) : null}
      </section>
      <ErrorNote code={error} />
      {confirmEl}
    </div> : null}
  </Sheet>;
}

/** Organizer: the perks you offer. Moderator: every active perk. One list; details in a sheet. */
export function ManagePerks({ moderator = false }) {
  const { t } = useI18n();
  const [{ loading, perks, error }, load] = usePerks(moderator ? "/api/perks" : "/api/organizer/perks");
  const [openId, setOpenId] = useState(null);
  const open = perks.find((perk) => perk.id === openId) ?? null;
  return <div className="view view--narrow">
    <PageHeader id="perks-title" title={moderator ? t("perks.modTitle") : t("perks.orgTitle")} lead={moderator ? t("perks.modLead") : t("perks.orgLead")}
      actions={moderator || (!loading && !error && !perks.length) ? null : <Link className="gm-btn gm-btn--primary gm-btn--sm" to="/app/perks/new"><Icon name="plus" />{t("perks.newTitle")}</Link>} />
    {loading ? <Skeleton card lines={4} />
      : error ? <ErrorNote code={error} />
        : !perks.length ? <Empty icon="gift" title={moderator ? t("perks.modNone") : t("perks.orgNoneTitle")}
          action={moderator ? null : <Link className="gm-btn gm-btn--primary" to="/app/perks/new"><Icon name="plus" />{t("perks.newTitle")}</Link>}>{moderator ? t("perks.modNoneD") : t("perks.orgNoneD")}</Empty>
          : <ListGroup label={t("perks.yourPerks")}>{perks.map((perk) => {
            const active = perk.active !== 0 && perk.active !== false;
            const used = perk.claims ? perk.claims.length : perk.limit == null ? null : perk.limit - (perk.remaining ?? 0);
            const claimsText = perk.limit == null ? `${used ?? "—"} ${t("perks.claimsUnlimited")}` : `${used ?? 0} ${t("perks.claimsOf", { total: perk.limit })}`;
            return <ListRow key={perk.id} onClick={() => setOpenId(perk.id)} title={perk.title}
              lead={<span className={`perk-icon${active ? " perk-icon--offered" : " perk-icon--archived"}`} aria-hidden="true"><Icon name={active ? "gift" : "archive"} /></span>}
              meta={moderator ? `${perk.organizer} · ${claimsText}` : claimsText}
              trailing={active ? null : <span className="perk-state perk-state--archived">{t("perks.archived")}</span>} />;
          })}</ListGroup>}
    {moderator ? null : <Link className="gm-link gm-small" to="/app/perks/available">{t("perks.forYouLink")}</Link>}
    <OrgPerkSheet perk={open} onClose={() => setOpenId(null)} onChanged={load} moderator={moderator} />
  </div>;
}
