import React, { useEffect, useMemo, useState } from "react";
import { CopyButton, Empty, ErrorNote, Icon, KIND_ICON, PageHeader, Segmented, Skeleton, Stat, StatRow } from "../ui.jsx";
import { KINDS } from "../marks.jsx";
import { Link } from "../lib/router.jsx";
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

const ratio = (perk) => perk.progress.reduce((sum, rule) => sum + Math.min(1, rule.have / rule.count), 0) / Math.max(1, perk.progress.length);

function usePerks(path) {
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

export function PerkCard({ perk, onClaimed }) {
  const { t } = useI18n();
  const state = perkState(perk);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fresh, setFresh] = useState(false);
  async function claim() {
    setBusy(true);
    setError(null);
    try {
      const { perk: updated } = await api(`/api/perks/${perk.id}/claim`, { body: {} });
      setFresh(true);
      onClaimed?.(updated);
    } catch (failure) { setError(failure.code ?? "unknown"); }
    setBusy(false);
  }
  return <article className={`perk perk--${state}`} aria-labelledby={`perk-${perk.id}`}>
    <div className="perk__head">
      <span className="perk__org"><Icon name="gift" />{perk.organizer}</span>
      <StateChip state={state} />
    </div>
    <div className="perk__body">
      <h3 id={`perk-${perk.id}`} className="perk__title">{perk.title}</h3>
      <p className="perk__desc">{perk.description}</p>
    </div>
    <div className="perk__rules">
      <span className="gm-label">{t("perks.requires")}</span>
      <ul>{perk.progress.map((rule, index) => <RuleRow key={index} rule={rule} />)}</ul>
    </div>
    <div className="perk__foot">
      {perk.claim ? <ClaimStub claim={perk.claim} fresh={fresh} /> : <>
        <Spots perk={perk} />
        {perk.mine ? <span className="gm-small">{t("perks.yours")}</span>
          : state === "unlocked" ? <button type="button" className="gm-btn gm-btn--primary gm-btn--sm" disabled={busy} onClick={claim}><Icon name="sparkle" />{busy ? t("auth.working") : t("perks.claim")}</button>
            : state === "soldout" ? <span className="gm-small">{t("perks.soldOutD")}</span>
              : <span className="gm-small">{t("perks.keepGoing")}</span>}
      </>}
    </div>
    <ErrorNote code={error} />
  </article>;
}

/** Builder: every active perk, what it asks for, and how close you are. */
export function BuilderPerks({ embedded = false }) {
  const { t } = useI18n();
  const [{ loading, perks, error }, , replace] = usePerks("/api/perks");
  const [filter, setFilter] = useState("all");
  const counts = useMemo(() => ({
    unlocked: perks.filter((perk) => perkState(perk) === "unlocked").length,
    claimed: perks.filter((perk) => perk.claim).length,
  }), [perks]);
  const sorted = useMemo(() => {
    const order = { unlocked: 0, claimed: 1, locked: 2, soldout: 3 };
    return [...perks].sort((a, b) => order[perkState(a)] - order[perkState(b)] || ratio(b) - ratio(a));
  }, [perks]);
  const shown = filter === "all" ? sorted : sorted.filter((perk) => (filter === "claimed" ? perk.claim : perkState(perk) === "unlocked"));
  const body = loading ? <div className="perk-grid"><Skeleton card lines={5} /><Skeleton card lines={5} /></div>
    : error ? <ErrorNote code={error} />
      : !perks.length ? <Empty icon="gift" title={t("perks.noneTitle")}>{t("perks.noneD")}</Empty>
        : <>
          <div className="toolbar">
            <Segmented label={t("perks.filter")} value={filter} onChange={setFilter} size="sm"
              options={[["all", `${t("perks.all")} · ${perks.length}`], ["unlocked", `${t("perks.state.unlocked")} · ${counts.unlocked}`], ["claimed", `${t("perks.state.claimed")} · ${counts.claimed}`]]} />
          </div>
          {shown.length ? <ul className="perk-grid">{shown.map((perk, index) => <li key={perk.id} style={{ "--i": index }}><PerkCard perk={perk} onClaimed={replace} /></li>)}</ul>
            : <Empty quiet>{t("perks.filterEmpty")}</Empty>}
        </>;
  if (embedded) return <section className="view-section" aria-labelledby="claim-title"><h2 id="claim-title" className="section-title">{t("perks.forYou")}</h2>{body}</section>;
  return <div className="view">
    <PageHeader id="perks-title" kicker={t("app.tabs.perks")} title={t("perks.title")} lead={t("perks.lead")} />
    {!loading && !error && perks.length ? <StatRow label={t("perks.title")}>
      <Stat label={t("perks.state.unlocked")} value={counts.unlocked} icon="sparkle" tone={counts.unlocked ? "blaze" : ""} />
      <Stat label={t("perks.state.claimed")} value={counts.claimed} icon="check" />
      <Stat label={t("perks.available")} value={perks.length} icon="gift" />
    </StatRow> : null}
    {body}
  </div>;
}

/** Dashboard teaser: how many are unlocked and the closest ones. */
export function PerksTeaser() {
  const { t } = useI18n();
  const [{ loading, perks, error }] = usePerks("/api/perks");
  if (error) return null;
  const open = perks.filter((perk) => !perk.claim && perk.remaining !== 0).sort((a, b) => ratio(b) - ratio(a)).slice(0, 3);
  const unlocked = perks.filter((perk) => perkState(perk) === "unlocked").length;
  return <section className="panel perks-teaser" aria-labelledby="teaser-title">
    <div className="section-head">
      <h2 id="teaser-title" className="card-title"><Icon name="gift" />{t("app.tabs.perks")}</h2>
      {unlocked ? <span className="perk-state perk-state--unlocked"><Icon name="sparkle" className="icon" />{t("perks.unlockedN", { n: unlocked })}</span> : null}
    </div>
    {loading ? <Skeleton lines={3} /> : !open.length ? <p className="gm-small">{perks.length ? t("perks.allClaimed") : t("perks.noneD")}</p>
      : <ul className="teaser-list">{open.map((perk) => <li key={perk.id}>
        <span className="teaser-list__text"><b>{perk.title}</b><span className="gm-small">{perk.organizer}</span></span>
        <span className="teaser-list__bar" aria-label={t("perks.percent", { n: Math.round(ratio(perk) * 100) })}><span style={{ width: `${Math.round(ratio(perk) * 100)}%` }} className={perk.eligible ? "is-full" : ""} /></span>
      </li>)}</ul>}
    <Link className="gm-link gm-small" to="/app/perks">{t("perks.seeAll")} →</Link>
  </section>;
}

/* ---------- Organizer: compose a perk ---------- */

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

function PerkComposer({ onCreated }) {
  const { t } = useI18n();
  const text = useRuleText();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState([blankRule()]);
  const [limited, setLimited] = useState(false);
  const [limit, setLimit] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const clean = rules.map((rule) => ({ count: Number(rule.count) || 1, ...(rule.kind ? { kind: rule.kind } : {}), ...(rule.format ? { format: rule.format } : {}), ...(rule.onChain ? { onChain: true } : {}) }));
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const { perk } = await api("/api/perks", { body: { title: title.trim(), description: description.trim(), rules: clean, limit: limited ? Number(limit) : null } });
      setDone(perk.title);
      setTitle(""); setDescription(""); setRules([blankRule()]); setLimited(false);
      onCreated?.();
    } catch (failure) { setError(failure.code ?? "unknown"); }
    setBusy(false);
  }
  return <form className="gm-card composer" onSubmit={submit} aria-labelledby="composer-title">
    <div className="settings-head">
      <span className="setup-card__icon"><Icon name="plus" /></span>
      <div className="stack stack--tight"><h2 id="composer-title" className="card-title">{t("perks.newTitle")}</h2><p className="gm-small">{t("perks.newLead")}</p></div>
    </div>
    <label className="gm-field"><span className="gm-field__label">{t("perks.fTitle")}</span>
      <input className="gm-input" required maxLength={80} value={title} onChange={(change) => setTitle(change.target.value)} placeholder={t("perks.fTitlePh")} />
      <span className="gm-field__hint counter">{title.length}/80</span></label>
    <label className="gm-field"><span className="gm-field__label">{t("perks.fDesc")}</span>
      <textarea className="gm-textarea" required maxLength={400} value={description} onChange={(change) => setDescription(change.target.value)} placeholder={t("perks.fDescPh")} />
      <span className="gm-field__hint counter">{description.length}/400</span></label>
    <div className="gm-field">
      <span className="gm-field__label">{t("perks.fRules")}</span>
      <span className="gm-field__hint">{t("perks.fRulesHint")}</span>
      <div className="rule-list">{rules.map((rule, index) => <RuleEditor key={index} index={index} rule={rule} canRemove={rules.length > 1}
        onChange={(next) => setRules(rules.map((item, i) => (i === index ? next : item)))} onRemove={() => setRules(rules.filter((_, i) => i !== index))} />)}</div>
      {rules.length < MAX_RULES ? <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm add-rule" onClick={() => setRules([...rules, blankRule()])}><Icon name="plus" />{t("perks.addRule")}</button> : null}
    </div>
    <div className="gm-field">
      <label className="gm-switch switch-row"><span className="gm-switch__text">{t("perks.fLimit")}<small>{limited ? t("perks.fLimitOn") : t("perks.unlimited")}</small></span>
        <input type="checkbox" checked={limited} onChange={(change) => setLimited(change.target.checked)} /></label>
      {limited ? <label className="gm-field"><span className="gm-field__label">{t("perks.fSpots")}</span>
        <input className="gm-input gm-input--mono limit-input" type="number" min={1} max={100000} required value={limit} onChange={(change) => setLimit(change.target.value)} /></label> : null}
    </div>
    <div className="composer__preview" aria-live="polite">
      <span className="gm-label">{t("perks.preview")}</span>
      <p><b>{title.trim() || t("perks.fTitlePh")}</b></p>
      <ul>{clean.map((rule, index) => <li key={index}><Icon name={KIND_ICON[rule.kind] ?? "trail"} />{text(rule)}</li>)}</ul>
      <span className="gm-small">{limited ? t("perks.spotsLeft", { n: Number(limit) || 0, total: Number(limit) || 0 }) : t("perks.unlimited")}</span>
    </div>
    <ErrorNote code={error} />
    {done ? <div className="gm-banner gm-banner--onchain" role="status"><Icon name="check" /><span>{t("perks.created", { title: done })}</span></div> : null}
    <button className="gm-btn gm-btn--primary" disabled={busy}><Icon name="gift" />{busy ? t("auth.working") : t("perks.publish")}</button>
  </form>;
}

function ArchiveButton({ perk, onDone }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function archive() {
    if (!confirm(t("perks.archiveConfirm", { title: perk.title }))) return;
    setBusy(true);
    setError(null);
    try { await api(`/api/perks/${perk.id}/archive`, { body: {} }); await onDone(); }
    catch (failure) { setError(failure.code ?? "unknown"); setBusy(false); }
  }
  return <>
    <button type="button" className="gm-btn gm-btn--ghost gm-btn--sm" disabled={busy} onClick={archive}><Icon name="archive" />{t("perks.archive")}</button>
    <ErrorNote code={error} />
  </>;
}

function OrgPerkRow({ perk, onChanged, moderator = false }) {
  const { t, date } = useI18n();
  const text = useRuleText();
  const active = perk.active !== 0 && perk.active !== false;
  const claims = perk.claims ?? null;
  const used = perk.limit == null ? null : perk.limit - (perk.remaining ?? 0);
  return <article className={`org-perk${active ? "" : " is-archived"}`}>
    <div className="org-perk__main">
      <div className="org-perk__title">
        <h3 className="card-title">{perk.title}</h3>
        {active ? <span className="perk-state perk-state--live"><span className="live-dot" />{t("perks.live")}</span> : <span className="perk-state perk-state--archived"><Icon name="archive" className="icon" />{t("perks.archived")}</span>}
      </div>
      <p className="gm-small">{moderator ? `${perk.organizer} · ` : ""}{t("perks.createdOn", { when: date(perk.createdAt) })}</p>
      <ul className="org-perk__rules">{perk.rules.map((rule, index) => <li key={index}><Icon name={KIND_ICON[rule.kind] ?? "trail"} />{text(rule)}</li>)}</ul>
    </div>
    <div className="org-perk__side">
      <div className="org-perk__count">
        <b>{claims ? claims.length : used ?? "—"}</b>
        <span className="gm-small">{perk.limit == null ? t("perks.claimsUnlimited") : t("perks.claimsOf", { total: perk.limit })}</span>
        {perk.limit != null ? <span className="rule__bar" aria-hidden="true"><span style={{ width: `${Math.min(100, ((claims ? claims.length : used) / perk.limit) * 100)}%` }} /></span> : null}
      </div>
      {active ? <ArchiveButton perk={perk} onDone={onChanged} /> : null}
    </div>
    {claims ? <details className="claimers">
      <summary><Icon name="chevron" />{t("perks.claimers", { n: claims.length })}</summary>
      {claims.length ? <table className="table">
        <thead><tr><th scope="col">{t("perks.colName")}</th><th scope="col">{t("perks.code")}</th><th scope="col">{t("perks.colWhen")}</th></tr></thead>
        <tbody>{claims.map((claim) => <tr key={claim.code}><td>{claim.name}</td><td className="pass__mono">{claim.code}</td><td>{date(claim.claimedAt)}</td></tr>)}</tbody>
      </table> : <p className="gm-small">{t("perks.noClaims")}</p>}
    </details> : null}
  </article>;
}

/** Organizer: build perks and follow their claims. Moderator: every active perk, read-only, with archive. */
export function ManagePerks({ moderator = false }) {
  const { t } = useI18n();
  const { data } = useSession();
  const [{ loading, perks, error }, load] = usePerks(moderator ? "/api/perks" : "/api/organizer/perks");
  const [tab, setTab] = useState("offer");
  const live = perks.filter((perk) => perk.active !== 0 && perk.active !== false);
  const claimsTotal = perks.reduce((sum, perk) => sum + (perk.claims?.length ?? 0), 0);
  const list = loading ? <div className="stack"><Skeleton card lines={4} /><Skeleton card lines={4} /></div>
    : error ? <ErrorNote code={error} />
      : !perks.length ? <Empty icon="gift" title={moderator ? t("perks.modNone") : t("perks.orgNoneTitle")}>{moderator ? t("perks.modNoneD") : t("perks.orgNoneD")}</Empty>
        : <div className="org-perk-list">{perks.map((perk) => <OrgPerkRow key={perk.id} perk={perk} onChanged={load} moderator={moderator} />)}</div>;
  return <div className="view">
    <PageHeader id="perks-title" kicker={moderator ? t("mod.kicker") : data.profile.organizerName} title={moderator ? t("perks.modTitle") : t("perks.orgTitle")}
      lead={moderator ? t("perks.modLead") : t("perks.orgLead")}
      actions={moderator ? null : <Segmented label={t("app.tabs.perks")} value={tab} onChange={setTab} size="sm" options={[["offer", t("perks.tabOffer"), "gift"], ["claim", t("perks.tabClaim"), "sparkle"]]} />} />
    {tab === "claim" && !moderator ? <BuilderPerks embedded /> : <>
      {!loading && !error && perks.length ? <StatRow label={t("perks.title")}>
        <Stat label={t("perks.live")} value={live.length} icon="gift" />
        {moderator ? null : <Stat label={t("perks.claimsTotal")} value={claimsTotal} icon="ticket" tone={claimsTotal ? "blaze" : ""} />}
        {moderator ? <Stat label={t("perks.organizers")} value={new Set(perks.map((perk) => perk.organizer)).size} icon="calendar" /> : <Stat label={t("perks.archived")} value={perks.length - live.length} icon="archive" />}
      </StatRow> : null}
      <div className={moderator ? "" : "split"}>
        <section className="view-section" aria-labelledby="perk-list-title">
          <h2 id="perk-list-title" className="section-title">{moderator ? t("perks.modList") : t("perks.yourPerks")}</h2>
          {list}
        </section>
        {moderator ? null : <PerkComposer onCreated={load} />}
      </div>
    </>}
  </div>;
}
