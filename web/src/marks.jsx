import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Empty, ErrorNote, Icon, KindTag, KIND_ICON, Pill, explorer, shortHash } from "./ui.jsx";
import { Facts, Help, Sheet } from "./kit.jsx";
import { useI18n } from "./lib/i18n.jsx";

export const markState = (mark, flags = {}) =>
  flags.failed ? "failed" : flags.pending ? "pending" : mark.status === "confirmed" ? "onchain" : "verified";

export const KINDS = ["attendance", "winner", "staff", "speaker"];

/**
 * One mark as a collectible pass: a kind band, the event, who signed it, then a perforated stub
 * with date, proof and the Stellar transaction. Shown in full only inside the mark sheet.
 */
export function Pass({ mark, network, flags, showPerson = false, fresh = false }) {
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
        ? <span className="pass__mono">{shortHash(mark.hash)}</span>
        : <span className="pass__muted">{t("mark.notYet")}</span>}</dd></div>
    </dl>
  </article>;
}

/** The compact row used in every list. The whole row opens the mark's details. */
export function MarkRow({ mark, flags, onOpen, showPerson = false, fresh = false }) {
  const { t, date } = useI18n();
  const state = markState(mark, flags);
  return <button type="button" className={`mark-row mark-row--${mark.kind}${fresh ? " is-new" : ""}`} onClick={() => onOpen?.(mark)}
    aria-label={`${mark.title}. ${t(`mark.${mark.kind}`)}. ${t(`mark.${state}`)}. ${t("mark.details")}`}>
    <span className={`mark-row__kind kind-dot kind-dot--${mark.kind}`} aria-hidden="true"><Icon name={KIND_ICON[mark.kind] ?? "pin"} /></span>
    <span className="mark-row__text">
      <span className="mark-row__title">{mark.title}</span>
      <span className="mark-row__meta">{t(`mark.${mark.kind}`)} · {showPerson ? mark.learnerName : mark.organizer} · {date(mark.eventDate)}</span>
    </span>
    <span className="mark-row__state"><StateGlyph state={state} /></span>
  </button>;
}

/** A small, quiet version of the trust pill for dense lists: glyph + short word. */
export function StateGlyph({ state }) {
  const { t } = useI18n();
  return <span className={`state-glyph state-glyph--${state}`}>
    <span className="state-glyph__dot" aria-hidden="true">{state === "onchain" ? <Icon name="knot" className="" /> : state === "verified" ? <Icon name="check" className="" /> : state === "failed" ? <Icon name="bang" className="" /> : null}</span>
    <span className="state-glyph__text">{t(`mark.${state}`)}</span>
  </span>;
}

/** Everything about one mark, in plain words, with the technical parts one tap away. */
export function MarkSheet({ mark, network, flags, onClose, showPerson = false, action }) {
  const { t } = useI18n();
  const state = mark ? markState(mark, flags) : "verified";
  return <Sheet open={Boolean(mark)} onClose={onClose} title={mark?.title ?? ""} kicker={t("mark.sheetKicker")}>
    {mark ? <div className="mark-sheet">
      <Pass mark={mark} network={network} flags={flags} showPerson={showPerson} />
      <div className="mark-sheet__explain">
        <h3 className="mark-sheet__h">{t(`mark.explain.${state}.title`)}</h3>
        <p>{state === "failed" && flags?.needsWallet ? t("mark.needsWallet") : t(`mark.explain.${state}.body`)}</p>
        <Help term={state === "onchain" ? "onchain" : "verified"} />
      </div>
      <dl className="mark-sheet__facts">
        <div><dt>{t("mark.signedBy")}</dt><dd>{mark.organizer}</dd></div>
        {showPerson ? <div><dt>{t("mark.person")}</dt><dd>{mark.learnerName}</dd></div> : null}
        <div><dt>{t("mark.proof")} <Help term="proof" compact /></dt><dd className="pass__mono mark-sheet__hash">{mark.commitment}</dd></div>
      </dl>
      {mark.hash ? <a className="gm-btn gm-btn--soft gm-btn--block" href={explorer(network, "tx", mark.hash)} target="_blank" rel="noreferrer noopener">
        {t("mark.tx")}<Icon name="external" /></a> : null}
      {action ?? null}
    </div> : null}
  </Sheet>;
}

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
    sign *= n % 2 ? -1 : 1;
  }
  return <svg className="gm-trail__spine" width={SPINE_X * 2} height={geo.h} aria-hidden="true" focusable="false">
    <g className="gm-trail__rungs">{rungs}</g>
    <path className="gm-trail__ink" d={b} />
    <path className="gm-trail__blaze" d={a} />
  </svg>;
}

/** The helix trail: newest first, each mark sits on a node where the strands cross. */
export function TrailList({ marks, flagsFor = () => ({}), onOpen, showPerson, freshId, empty, label }) {
  const { t } = useI18n();
  const listRef = useRef(null);
  if (!marks.length) return empty ?? <Empty title={t("home.empty")}>{t("home.emptyD")}</Empty>;
  return <div className="gm-trail-wrap">
    <ol className="gm-trail" ref={listRef} aria-label={label}>
      {marks.map((mark) => {
        const flags = flagsFor(mark);
        const state = markState(mark, flags);
        return <li key={mark.id}>
          <span className={`gm-node gm-node--${state}${mark.id === freshId ? " gm-node--new" : ""}`} />
          <MarkRow mark={mark} flags={flags} showPerson={showPerson} onOpen={onOpen} fresh={mark.id === freshId} />
        </li>;
      })}
    </ol>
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

/** The trail summary as one readable line, not a row of boxes. */
export function TrailFacts({ marks }) {
  const { t } = useI18n();
  const stats = trailStats(marks);
  return <Facts label={t("passport.stats")} items={[
    [stats.total, t("passport.marksN", { n: stats.total })],
    stats.wins ? [stats.wins, t("passport.winsN", { n: stats.wins })] : null,
    [stats.onchain, t("passport.onchainN", { n: stats.onchain })],
  ]} />;
}

/** The passport: optional filter by kind and the helix trail. Details open in a sheet. */
export function Passport({ marks, network, empty, title, titleId }) {
  const { t, lang } = useI18n();
  const [kind, setKind] = useState("all");
  const [open, setOpen] = useState(null);
  const counts = useMemo(() => Object.fromEntries(KINDS.map((key) => [key, marks.filter((mark) => mark.kind === key).length])), [marks]);
  const kinds = KINDS.filter((key) => counts[key]);
  const shown = kind === "all" ? marks : marks.filter((mark) => mark.kind === kind);
  if (!marks.length) return empty ?? <Empty title={t("home.empty")}>{t("home.emptyD")}</Empty>;
  return <section className="passport" aria-labelledby={titleId}>
    {title || kinds.length > 1 ? <div className="passport__bar">
      {title ? <h2 id={titleId} className="section-title">{title}</h2> : null}
      {kinds.length > 1 ? <div className="filter-chips" role="group" aria-label={t("passport.filter")}>
        <button type="button" className="chip" aria-pressed={kind === "all"} onClick={() => setKind("all")}>{t("passport.all")}</button>
        {kinds.map((key) => <button key={key} type="button" className="chip" aria-pressed={kind === key} onClick={() => setKind(key)}>
          {t(`passport.kinds.${key}`)} <span className="chip__count">{counts[key]}</span></button>)}
      </div> : null}
    </div> : null}
    <TrailList marks={shown} onOpen={setOpen} key={`${kind}-${lang}`} label={title} />
    <MarkSheet mark={open} network={network} onClose={() => setOpen(null)} />
  </section>;
}

/** Genomap vs Stellar, row by row. "Stellar wins." */
export function VerifyReport({ report, marks, error, busy, onAgain }) {
  const { t, date } = useI18n();
  if (error) {
    return <div className="verify">
      <ErrorNote code={error} />
      {onAgain ? <button className="gm-btn gm-btn--soft gm-btn--sm" type="button" onClick={onAgain} disabled={busy}><Icon name="refresh" />{t("common.retry")}</button> : null}
    </div>;
  }
  if (!report) return null;
  const byId = new Map(report.results.map((row) => [row.id, row.status]));
  const tick = (status) => status === "match"
    ? <span className="gm-tick gm-tick--ok"><Icon name="check" className="" /><span className="gm-sr">{t("verify.match")}</span></span>
    : status === "local_only" ? <span className="gm-tick gm-tick--wait"><span className="gm-sr">{t("verify.local")}</span></span>
      : <span className="gm-tick gm-tick--miss"><Icon name="bang" className="" /><span className="gm-sr">{t("verify.missing")}</span></span>;
  const time = report.checkedAt ? new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(new Date(report.checkedAt)) : null;
  return <div className="verify">
    <VerifyVerdict report={report} />
    <p className="gm-small">{t("verify.stellarWins")}</p>
    <div className="gm-compare" role="table" aria-label={t("verify.title")}>
      <div className="gm-compare__head gm-label" role="row"><span role="columnheader">{t("verify.colMark")}</span><span role="columnheader">{t("verify.genomap")}</span><span role="columnheader">{t("verify.stellar")}</span></div>
      {marks.map((mark) => {
        const status = byId.get(mark.id) ?? "local_only";
        return <div key={mark.id} role="row" className={`gm-compare__row${status === "missing_on_chain" ? " is-mismatch" : ""}`}>
          <span role="cell" className="compare__mark"><b>{mark.title}</b><span className="gm-small">{t(`mark.${mark.kind}`)} · {date(mark.eventDate)}</span></span>
          <span role="cell"><span className="gm-tick gm-tick--ok"><Icon name="check" className="" /><span className="gm-sr">{t("verify.inGenomap")}</span></span></span>
          <span role="cell">{tick(status)}</span>
        </div>;
      })}
    </div>
    <ul className="verify__legend" aria-label={t("verify.legend")}>
      <li><span className="gm-tick gm-tick--ok"><Icon name="check" className="" /></span>{t("verify.match")}</li>
      <li><span className="gm-tick gm-tick--wait" />{t("verify.local")}</li>
      <li><span className="gm-tick gm-tick--miss"><Icon name="bang" className="" /></span>{t("verify.missing")}</li>
    </ul>
    {report.contractId ? <a className="gm-link gm-small verify__contract" href={explorer(report.network, "contract", report.contractId)} target="_blank" rel="noreferrer noopener">
      {t("verify.contract")} {shortHash(report.contractId)} <Icon name="external" /></a> : null}
    {onAgain ? <button className="gm-btn gm-btn--soft gm-btn--sm verify__again" type="button" onClick={onAgain} disabled={busy}>
      <Icon name="refresh" />{busy ? t("verify.checking") : t("verify.again")}{time && !busy ? <span className="verify__time">· {time}</span> : null}
    </button> : null}
  </div>;
}

/** The verdict alone: one sentence that a non-technical reader can trust or doubt. */
export function VerifyVerdict({ report, compact = false }) {
  const { t } = useI18n();
  const checkable = report.results.filter((row) => row.status !== "local_only");
  const ok = checkable.filter((row) => row.status === "match").length;
  const bad = checkable.length - ok;
  const clean = bad === 0 && report.onChainOnly === 0;
  return <div className={`verdict ${clean ? "is-match" : "is-mismatch"}${compact ? " verdict--compact" : ""}`} role="status">
    <span className="verdict__seal" aria-hidden="true"><Icon name={clean ? "knot" : "bang"} className="" /></span>
    <span className="verdict__text">
      <strong>{clean ? t("verify.match") : t("verify.mismatch")}</strong>
      <span>{clean ? t("verify.matchD", { ok, total: report.results.length, when: t("verify.justNow") }) : t("verify.mismatchD", { n: bad })}</span>
      {report.onChainOnly ? <span>{t("verify.onlyChain", { n: report.onChainOnly })}</span> : null}
    </span>
  </div>;
}
