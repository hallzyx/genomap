import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Empty, ErrorNote, Icon, KindTag, Pill, Segmented, Stat, StatRow, explorer, shortHash } from "./ui.jsx";
import { useI18n } from "./lib/i18n.jsx";

export const markState = (mark, flags = {}) =>
  flags.failed ? "failed" : flags.pending ? "pending" : mark.status === "confirmed" ? "onchain" : "verified";

export const KINDS = ["attendance", "winner", "staff", "speaker"];

/**
 * One mark as a collectible pass: a kind band, the event, who signed it, then a perforated stub
 * with date, proof (commitment) and the Stellar transaction. Hover tilts it a little (CSS only).
 */
export function Pass({ mark, network, flags, action, showPerson = false, fresh = false }) {
  const { t, date } = useI18n();
  const state = markState(mark, flags);
  const proof = mark.commitment.slice(0, 8).toUpperCase();
  return <article className={`pass pass--${mark.kind} pass--${state}${fresh ? " is-new" : ""}`}>
    <div className="pass__band">
      <KindTag kind={mark.kind} />
      <Pill state={state} />
    </div>
    <div className="pass__body">
      <h3 className="pass__title">{mark.title}</h3>
      <p className="pass__org">{showPerson ? <><Icon name="user" />{mark.learnerName}</> : t("mark.by", { org: mark.organizer })}</p>
    </div>
    <div className="pass__perf" aria-hidden="true" />
    <dl className="pass__stub">
      <div><dt>{t("mark.date")}</dt><dd><time dateTime={mark.eventDate}>{date(mark.eventDate)}</time></dd></div>
      <div><dt>{t("mark.proof")}</dt><dd className="pass__mono" title={mark.commitment}>#{proof}</dd></div>
      <div className="pass__tx"><dt>Stellar</dt><dd>{mark.hash
        ? <a className="pass__link" href={explorer(network, "tx", mark.hash)} target="_blank" rel="noreferrer noopener" title={t("mark.tx")}>
          <span className="pass__mono">{shortHash(mark.hash)}</span><Icon name="external" /><span className="gm-sr">{t("mark.tx")}</span></a>
        : <span className="pass__muted">{t("mark.notYet")}</span>}</dd></div>
    </dl>
    {state === "failed" ? <p className="pass__note" role="alert">{flags?.needsWallet ? t("mark.needsWallet") : t("mark.failedD")}</p> : null}
    {action ? <div className="pass__actions">{action}</div> : null}
  </article>;
}

/** Kept for callers that still say MarkCard. */
export const MarkCard = Pass;

const SPINE_X = 18; // centre of the spine column (see .gm-trail padding)
const SPINE_AMP = 8;
const HALF_WAVE = 34; // target px per half wave; rounded so every segment ends on a crossing

/**
 * The helix spine. Measures where each node sits and draws two strands that cross
 * exactly at every node (whole half-waves per segment), starting and ending on a node.
 */
function Spine({ listRef, count }) {
  const [geo, setGeo] = useState(null);
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const measure = () => {
      // node -> li -> ol: offsets are layout values, so the ignite animation (a transform) can't skew them
      const ys = [...list.querySelectorAll(":scope > li > .gm-node")].map((node) => node.offsetTop + node.parentElement.offsetTop + node.offsetHeight / 2);
      setGeo({ ys, h: list.offsetHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [listRef, count]);
  if (!geo || geo.ys.length < 2) return null;
  let a = "", b = "", sign = 1;
  const rungs = [];
  for (let i = 0; i < geo.ys.length - 1; i += 1) {
    const y0 = geo.ys[i], y1 = geo.ys[i + 1], span = y1 - y0;
    const n = Math.max(2, Math.round(span / HALF_WAVE));
    const steps = Math.max(12, Math.round(span / 3));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps, y = (y0 + span * t).toFixed(1);
      const w = sign * SPINE_AMP * Math.sin(Math.PI * n * t);
      a += `${a ? "L" : "M"}${(SPINE_X + w).toFixed(1)} ${y}`;
      b += `${b ? "L" : "M"}${(SPINE_X - w).toFixed(1)} ${y}`;
    }
    for (let k = 0; k < n; k += 1) {
      const y = (y0 + span * (k + 0.5) / n).toFixed(1);
      rungs.push(<line key={`${i}-${k}`} x1={SPINE_X - SPINE_AMP + 3} x2={SPINE_X + SPINE_AMP - 3} y1={y} y2={y} />);
    }
    sign *= n % 2 ? -1 : 1; // keep the strands flowing smoothly through each node
  }
  return <svg className="gm-trail__spine" width={SPINE_X * 2} height={geo.h} aria-hidden="true" focusable="false">
    <g className="gm-trail__rungs">{rungs}</g>
    <path className="gm-trail__ink" d={b} />
    <path className="gm-trail__blaze" d={a} />
  </svg>;
}

/** The helix trail: newest first, each pass sits on a node where the strands cross. */
export function TrailList({ marks, network, flagsFor = () => ({}), actionFor, showPerson, freshId, empty }) {
  const { t } = useI18n();
  const listRef = useRef(null);
  if (!marks.length) return empty ?? <Empty title={t("home.empty")}>{t("home.emptyD")}</Empty>;
  return <div className="gm-trail-wrap">
    <ol className="gm-trail" ref={listRef}>
    {marks.map((mark) => {
      const flags = flagsFor(mark);
      const state = markState(mark, flags);
      return <li key={mark.id}>
        <span className={`gm-node gm-node--${state}${mark.id === freshId ? " gm-node--new" : ""}`} />
        <Pass mark={mark} network={network} flags={flags} showPerson={showPerson} action={actionFor?.(mark, flags)} fresh={mark.id === freshId} />
      </li>;
    })}
    </ol>
    {/* after the list so its ref is attached when the spine measures */}
    <Spine listRef={listRef} count={marks.length} />
  </div>;
}

/** Numbers that summarise a trail. Every value is counted from the marks themselves. */
export function trailStats(marks) {
  return {
    total: marks.length,
    wins: marks.filter((mark) => mark.kind === "winner").length,
    onchain: marks.filter((mark) => mark.status === "confirmed").length,
    events: new Set(marks.map((mark) => `${mark.title}·${mark.eventDate}`)).size,
  };
}

export function TrailStats({ marks }) {
  const { t } = useI18n();
  const stats = trailStats(marks);
  return <StatRow label={t("passport.stats")}>
    <Stat label={t("passport.total")} value={stats.total} icon="trail" />
    <Stat label={t("passport.wins")} value={stats.wins} icon="trophy" tone={stats.wins ? "blaze" : ""} />
    <Stat label={t("passport.onchain")} value={stats.onchain} icon="knot" tone={stats.onchain ? "onchain" : ""} />
    <Stat label={t("passport.events")} value={stats.events} icon="calendar" />
  </StatRow>;
}

const VIEW_KEY = "gm-trail-view";

/** The passport: filters by kind, a grid of passes or the helix timeline. Shared by builder and public views. */
export function Passport({ marks, network, empty, title, titleId }) {
  const { t, lang } = useI18n();
  const [kind, setKind] = useState("all");
  const [view, setViewState] = useState(() => { try { return localStorage.getItem(VIEW_KEY) === "timeline" ? "timeline" : "grid"; } catch { return "grid"; } });
  const setView = (value) => { try { localStorage.setItem(VIEW_KEY, value); } catch { /* optional */ } setViewState(value); };
  const counts = useMemo(() => Object.fromEntries(KINDS.map((key) => [key, marks.filter((mark) => mark.kind === key).length])), [marks]);
  const shown = kind === "all" ? marks : marks.filter((mark) => mark.kind === kind);
  if (!marks.length) return empty ?? <Empty title={t("home.empty")}>{t("home.emptyD")}</Empty>;
  return <section className="passport" aria-labelledby={titleId}>
    <div className="passport__bar">
      {title ? <h2 id={titleId} className="section-title">{title}</h2> : null}
      <div className="passport__tools">
        <div className="gm-chips filter-chips" role="group" aria-label={t("passport.filter")}>
          <button type="button" className="gm-chip" aria-pressed={kind === "all"} onClick={() => setKind("all")}>{t("passport.all")}<span className="gm-chip__count">{marks.length}</span></button>
          {KINDS.filter((key) => counts[key]).map((key) => <button key={key} type="button" className="gm-chip" aria-pressed={kind === key} onClick={() => setKind(key)}>
            {t(`passport.kinds.${key}`)}<span className="gm-chip__count">{counts[key]}</span></button>)}
        </div>
        <Segmented label={t("passport.view")} value={view} onChange={setView} size="sm"
          options={[["grid", t("passport.grid"), "grid"], ["timeline", t("passport.timeline"), "list"]]} />
      </div>
    </div>
    {view === "grid"
      ? <ul className="pass-grid" key={kind}>{shown.map((mark, index) => <li key={mark.id} style={{ "--i": index }}><Pass mark={mark} network={network} /></li>)}</ul>
      : <TrailList marks={shown} network={network} key={`${kind}-${lang}`} />}
  </section>;
}

/** Genomap vs Stellar, row by row. "Stellar wins." */
export function VerifyReport({ report, marks, error, busy, onAgain }) {
  const { t, date } = useI18n();
  if (error) {
    return <div className="verify">
      <ErrorNote code={error} />
      {onAgain ? <button className="gm-btn gm-btn--secondary gm-btn--sm" type="button" onClick={onAgain} disabled={busy}><Icon name="refresh" />{t("common.retry")}</button> : null}
    </div>;
  }
  if (!report) return null;
  const byId = new Map(report.results.map((row) => [row.id, row.status]));
  const checkable = report.results.filter((row) => row.status !== "local_only");
  const ok = checkable.filter((row) => row.status === "match").length;
  const bad = checkable.length - ok;
  const clean = bad === 0 && report.onChainOnly === 0;
  const tick = (status) => status === "match"
    ? <span className="gm-tick gm-tick--ok"><Icon name="check" className="" /><span className="gm-sr">{t("verify.match")}</span></span>
    : status === "local_only" ? <span className="gm-tick gm-tick--wait"><span className="gm-sr">{t("verify.local")}</span></span>
      : <span className="gm-tick gm-tick--miss"><Icon name="bang" className="" /><span className="gm-sr">{t("verify.missing")}</span></span>;
  const time = report.checkedAt ? new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(new Date(report.checkedAt)) : null;
  return <div className="verify">
    <div className={`verify__banner ${clean ? "is-match" : "is-mismatch"}`} role="status">
      <span className="verify__seal" aria-hidden="true"><Icon name={clean ? "knot" : "bang"} className="" /></span>
      <div className="verify__text">
        <strong>{clean ? t("verify.match") : t("verify.mismatch")}</strong>
        <span>{clean
          ? t("verify.matchD", { ok, total: report.results.length, when: t("verify.justNow") })
          : t("verify.mismatchD", { n: bad })}</span>
        {report.onChainOnly ? <span>{t("verify.onlyChain", { n: report.onChainOnly })}</span> : null}
      </div>
      {report.contractId ? <a className="verify__contract" href={explorer(report.network, "contract", report.contractId)} target="_blank" rel="noreferrer noopener">
        <span className="gm-label">{t("verify.contract")}</span><span className="pass__mono">{shortHash(report.contractId)}</span><Icon name="external" /></a> : null}
    </div>
    <div className="gm-compare" role="table" aria-label={t("verify.title")}>
      <div className="gm-compare__head gm-label" role="row"><span role="columnheader">{t("verify.colMark")}</span><span role="columnheader">{t("verify.genomap")}</span><span role="columnheader">{t("verify.stellar")}</span></div>
      {marks.map((mark) => {
        const status = byId.get(mark.id) ?? "local_only";
        return <div key={mark.id} role="row" className={`gm-compare__row${status === "missing_on_chain" ? " is-mismatch" : ""}`}>
          <span role="cell" className="compare__mark"><KindTag kind={mark.kind} plain /><b>{mark.title}</b><span className="gm-small">{date(mark.eventDate)}</span></span>
          <span role="cell"><span className="gm-tick gm-tick--ok"><Icon name="check" className="" /><span className="gm-sr">{t("verify.inGenomap")}</span></span></span>
          <span role="cell">{tick(status)}</span>
        </div>;
      })}
    </div>
    <div className="verify__foot">
      <ul className="verify__legend" aria-label={t("verify.legend")}>
        <li><span className="gm-tick gm-tick--ok"><Icon name="check" className="" /></span>{t("verify.match")}</li>
        <li><span className="gm-tick gm-tick--wait" />{t("verify.local")}</li>
        <li><span className="gm-tick gm-tick--miss"><Icon name="bang" className="" /></span>{t("verify.missing")}</li>
      </ul>
      {onAgain ? <button className="gm-btn gm-btn--secondary gm-btn--sm" type="button" onClick={onAgain} disabled={busy}>
        <Icon name="refresh" />{busy ? t("verify.checking") : t("verify.again")}{time && !busy ? <span className="verify__time">· {time}</span> : null}
      </button> : null}
    </div>
  </div>;
}
