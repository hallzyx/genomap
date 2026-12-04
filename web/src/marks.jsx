import React, { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CopyButton, Empty, ErrorNote, Icon, KIND_ICON, explorer, shortHash } from "./ui.jsx";
import { Disclosure, Facts, Help, Sheet } from "./kit.jsx";
import { useI18n } from "./lib/i18n.jsx";

export const markState = (mark, flags = {}) =>
  flags.failed ? "failed" : flags.pending ? "pending" : mark.status === "confirmed" ? "onchain" : "verified";

export const KINDS = ["attendance", "winner", "staff", "speaker"];

/**
 * A short, deterministic barcode drawn from the mark's commitment: same proof, same bars.
 * Decorative (the proof itself is printed next to it and in "Full proof").
 */
function Barcode({ value = "" }) {
  const nibbles = value.replace(/[^0-9a-f]/gi, "").slice(0, 44);
  const bars = [];
  let x = 0;
  const bar = (w, gap) => { bars.push(<rect key={bars.length} x={x} width={w} height="1" />); x += w + gap; };
  bar(1, 1); bar(1, 2);
  for (const char of nibbles) { const n = parseInt(char, 16); bar(1 + (n % 3), 1 + ((n >> 2) & 1)); }
  bar(1, 1); bar(1, 0);
  return <svg className="admit__bars" viewBox={`0 0 ${x} 1`} preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden="true" focusable="false">{bars}</svg>;
}

const STAMP_GLYPH = { onchain: "stellar", verified: "check", pending: "stellar", failed: "bang" };

/**
 * The rubber stamp that seals the ticket. Its ink says the trust state: plum-night with the
 * Stellar mark when anchored, warm grey when only signed, dashed amber while anchoring, dashed red
 * when it didn't anchor. Decorative: the state is also in the ticket's text for assistive tech.
 */
function Stamp({ state, network, seed, eventDate = "" }) {
  const { t } = useI18n();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const net = network === "testnet" ? "Testnet" : network ? "Mainnet" : "";
  const top = t(`mark.stamp.${state}`).toUpperCase();
  const bottom = ((state === "onchain" || state === "pending") && net ? net : eventDate.slice(0, 10).replace(/-/g, " · ")).toUpperCase();
  const dashed = state === "pending" || state === "failed";
  const ring = dashed ? { strokeDasharray: "5 3.2" } : {};
  const glyph = STAMP_GLYPH[state];
  const big = glyph === "stellar";
  return <svg className={`admit__stamp stamp--${state}`} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <defs>
      <path id={`top-${uid}`} d="M15.5 60a44.5 44.5 0 0 1 89 0" />
      <path id={`bot-${uid}`} d="M8.5 60a51.5 51.5 0 0 0 103 0" />
      <filter id={`ink-${uid}`} x="-4%" y="-4%" width="108%" height="108%">
        <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed={seed % 997} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="rough" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 2.05" result="speckle" />
        <feComposite in="rough" in2="speckle" operator="in" />
      </filter>
    </defs>
    <g className="stamp__ink" filter={`url(#ink-${uid})`}>
      <circle cx="60" cy="60" r="57" className="stamp__ring" style={ring} />
      <circle cx="60" cy="60" r="37.5" className="stamp__ring stamp__ring--in" style={ring} />
      <text className="stamp__arc" textAnchor="middle"><textPath href={`#top-${uid}`} startOffset="50%"
        {...(top.length > 17 ? { textLength: 128, lengthAdjust: "spacing" } : {})}>{top}</textPath></text>
      {bottom ? <text className="stamp__arc stamp__arc--sub" textAnchor="middle"><textPath href={`#bot-${uid}`} startOffset="50%">{bottom}</textPath></text> : null}
      <circle cx="9.5" cy="60" r="1.7" className="stamp__dot" /><circle cx="110.5" cy="60" r="1.7" className="stamp__dot" />
      <use href={`#i-${glyph}`} className={`stamp__glyph${state === "pending" ? " is-faint" : ""}`}
        x={big ? 42 : 45} y={big ? 42 : 45} width={big ? 36 : 30} height={big ? 36 : 30} />
    </g>
  </svg>;
}

/**
 * One mark as a sealed ticket: a kind band, the event in display type, receipt rows (date, who
 * signed), a die-cut perforation, and a stub with the proof serial and a barcode drawn from it.
 * A rubber stamp straddles the perforation and carries the trust state. It is a piece of paper
 * in both themes (a light island), so it reads as an object on the sheet.
 */
export function Pass({ mark, network, flags, showPerson = false }) {
  const { t, date } = useI18n();
  const state = markState(mark, flags);
  const seed = genomeSeed(mark.commitment);
  const serial = mark.commitment.slice(0, 8).toUpperCase();
  return <article className={`admit admit--${mark.kind} admit--${state}`} data-theme="light" style={{ "--stamp-rot": `${-5 - (seed % 9)}deg` }}>
    <div className="admit__main">
      <div className="admit__band">
        <span className="admit__kind"><Icon name={KIND_ICON[mark.kind] ?? "pin"} />{t(`mark.${mark.kind}`)}</span>
        <span className="admit__issuer" aria-hidden="true">Genomap</span>
      </div>
      <div className="admit__body">
        <h3 className="admit__title">{mark.title}</h3>
        <dl className="admit__rows">
          <div><dt>{t("mark.date")}</dt><dd><time dateTime={mark.eventDate}>{date(mark.eventDate)}</time></dd></div>
          <div><dt>{t("mark.format")}</dt><dd>{t(`organizer.format.${mark.eventFormat ?? "none"}`)}</dd></div>
          <div><dt>{t("mark.signedBy")}</dt><dd>{mark.organizer}</dd></div>
          {showPerson ? <div><dt>{t("mark.person")}</dt><dd>{mark.learnerName}</dd></div> : null}
          <div className="gm-sr"><dt>{t("mark.status")}</dt><dd>{t(`mark.${state}`)}</dd></div>
        </dl>
      </div>
    </div>
    <div className="admit__stub">
      <dl className="admit__serial">
        <div><dt>{t("mark.proof")}</dt><dd className="pass__mono">#{serial}</dd></div>
        <div><dt>Stellar</dt><dd>{mark.hash
          ? <span className="pass__mono">{shortHash(mark.hash)}</span>
          : <span className="admit__muted">{t("mark.notYet")}</span>}</dd></div>
      </dl>
      <Barcode value={mark.commitment} />
    </div>
    <Stamp state={state} network={network} seed={seed} eventDate={mark.eventDate} />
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
      <span className="mark-row__meta">{t(`mark.${mark.kind}`)} · {showPerson ? mark.learnerName : mark.organizer} · {date(mark.eventDate)}{mark.eventFormat ? ` · ${t(`organizer.format.${mark.eventFormat}`)}` : ""}</span>
    </span>
    <span className="mark-row__state"><StateGlyph state={state} /></span>
  </button>;
}

/** A small, quiet version of the trust pill for dense lists: glyph + short word. */
export function StateGlyph({ state }) {
  const { t } = useI18n();
  // On Stellar is shown by the network's own mark; the words stay for assistive tech and the tooltip.
  return <span className={`state-glyph state-glyph--${state}`} title={state === "onchain" ? t("mark.onchain") : undefined}>
    <span className="state-glyph__dot" aria-hidden="true">{state === "onchain" ? <Icon name="stellar" className="" /> : state === "verified" ? <Icon name="check" className="" /> : state === "failed" ? <Icon name="bang" className="" /> : null}</span>
    <span className="state-glyph__text">{t(`mark.${state}`)}</span>
  </span>;
}

/**
 * Everything about one mark: the sealed ticket first, then the actions, then the explanation and
 * the full proof behind two quiet disclosures. Nothing is lost, only ordered.
 */
export function MarkSheet({ mark, network, flags, onClose, showPerson = false, action }) {
  const { t } = useI18n();
  const state = mark ? markState(mark, flags) : "verified";
  const urgent = state === "pending" || state === "failed";
  return <Sheet open={Boolean(mark)} onClose={onClose} title={mark ? <>{t("mark.sheetKicker")}<span className="gm-sr">: {mark.title}</span></> : ""}>
    {mark ? <div className="mark-sheet">
      <Pass mark={mark} network={network} flags={flags} showPerson={showPerson} />
      {mark.hash || action ? <div className="mark-sheet__actions">
        {mark.hash ? <a className="gm-btn gm-btn--soft gm-btn--block" href={explorer(network, "tx", mark.hash)} target="_blank" rel="noreferrer noopener">
          <Icon name="stellar" />{t("mark.tx")}<Icon name="external" /></a> : null}
        {action ?? null}
      </div> : null}
      <div className="mark-sheet__more">
        <Disclosure label={t("mark.whatSeal")} defaultOpen={urgent} className="mark-sheet__disc">
          <p className="mark-sheet__lead"><strong>{t(`mark.explain.${state}.title`)}.</strong>{" "}
            {state === "failed" && flags?.needsWallet ? t("mark.needsWallet") : t(`mark.explain.${state}.body`)}</p>
          <Help term={state === "onchain" ? "onchain" : "verified"} />
        </Disclosure>
        <Disclosure label={t("mark.fullProof")} className="mark-sheet__disc">
          <dl className="mark-sheet__facts">
            <div><dt>{t("mark.proof")} <Help term="proof" compact /></dt><dd className="pass__mono mark-sheet__hash">{mark.commitment}</dd></div>
            {mark.hash ? <div><dt>{t("mark.txFull")}</dt><dd className="pass__mono mark-sheet__hash">{mark.hash}</dd></div> : null}
          </dl>
          <CopyButton text={mark.commitment} label={t("mark.copyProof")} className="gm-btn gm-btn--soft gm-btn--sm mark-sheet__copy" />
        </Disclosure>
      </div>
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
export function Spine({ listRef, count }) {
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
    <path className="gm-trail__ink" d={b} pathLength="1" />
    <path className="gm-trail__blaze" d={a} pathLength="1" />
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

/** A stable 32-bit hash (FNV-1a), so the same person always gets the same genome. */
export function genomeSeed(text = "") {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * The builder's genome tile: two strands (blaze = effort, cream = proof) on an ink tile.
 * Angle, twists and contours come from the seed, so the tile is unique and stable.
 * The strands open up as marks pile up: with no marks it is a single dotted line to a hollow node.
 */
export function GenomeAvatar({ seed, marks = 0, size = 112, kinds = [] }) {
  const rnd = (shift) => ((seed >>> shift) & 0xff) / 255;
  const angle = Math.round(-28 + rnd(0) * 56);
  const halves = 2 + (seed % 3);
  const flip = seed & 1 ? 1 : -1;
  const amp = marks ? Math.min(15, 6 + marks * 1.1) : 0;
  const top = 14, bottom = 82, cx = 48;
  let a = "", b = "";
  for (let s = 0; s <= 48; s += 1) {
    const t = s / 48, y = (top + (bottom - top) * t).toFixed(1);
    const w = flip * amp * Math.sin(Math.PI * halves * t);
    a += `${s ? "L" : "M"}${(cx + w).toFixed(1)} ${y}`;
    b += `${s ? "L" : "M"}${(cx - w).toFixed(1)} ${y}`;
  }
  const rungs = amp ? Array.from({ length: halves }, (_, k) => {
    const y = top + (bottom - top) * (k + 0.5) / halves;
    return <line key={k} x1={cx - amp + 4} x2={cx + amp - 4} y1={y} y2={y} />;
  }) : null;
  const knots = amp ? Array.from({ length: halves - 1 }, (_, k) => <circle key={k} className={kinds.length ? `is-${kinds[k % kinds.length]}` : undefined} cx={cx} cy={top + (bottom - top) * (k + 1) / halves} r="2.6" />) : null;
  const ox = 18 + rnd(8) * 60, oy = 18 + rnd(16) * 60;
  return <svg className="genome-tile" width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" focusable="false">
    <rect width="96" height="96" rx="26" className="genome-tile__bg" />
    <g className="genome-tile__topo">{[16, 30, 46, 64].map((r, i) => <ellipse key={r} cx={ox} cy={oy} rx={r * (1 + rnd(24) * 0.3)} ry={r} transform={`rotate(${angle * (i % 2 ? 1 : -1)} ${ox} ${oy})`} />)}</g>
    <g transform={`rotate(${angle} 48 48)`}>
      {amp ? <>
        <g className="genome-tile__rungs">{rungs}</g>
        <path className="genome-tile__proof" d={b} />
        <path className="genome-tile__effort" d={a} />
        <g className="genome-tile__knots">{knots}</g>
        <circle className="genome-tile__node" cx={cx} cy={bottom} r="6.5" />
      </> : <>
        <path className="genome-tile__single" d={`M${cx} ${top}V${bottom - 10}`} />
        <circle className="genome-tile__future" cx={cx} cy={bottom} r="6" />
      </>}
    </g>
  </svg>;
}

/**
 * The trail as one horizontal genome, oldest on the left. Every node is a mark and sits on a
 * crossing; wins are gold, staff plum, speaker dusk; an attended mark that is on Stellar is a
 * plum-night "coin" (solid disc, fine cream edge, outer ring) so it never reads as a staff dot;
 * the latest mark carries the blaze "you are here" ring. Decorative: the same facts are in the
 * numbers and the list.
 */
export function GenomeStrip({ marks }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const sorted = useMemo(() => [...marks].sort((x, y) => (x.eventDate < y.eventDate ? -1 : x.eventDate > y.eventDate ? 1 : 0)), [marks]);
  const H = 72, mid = 30, pad = 14;
  let body = null;
  if (width > 40) {
    const n = sorted.length;
    const lead = n ? Math.min(56, width * 0.12) : width - pad * 2;
    const x0 = pad + lead, x1 = width - pad;
    const xs = n === 1 ? [x1] : sorted.map((_, i) => x0 + (x1 - x0) * (i / Math.max(1, n - 1)));
    const amp = n < 2 ? 0 : Math.min(14, 5 + n * 0.8, Math.max(6, ((x1 - x0) / (n - 1)) * 0.45));
    let a = `M${pad} ${mid}L${xs[0] ?? x1} ${mid}`, b = "", sign = 1;
    const rungs = [];
    if (amp) {
      a = `M${pad} ${mid}L${xs[0]} ${mid}`; b = `M${xs[0]} ${mid}`;
      for (let i = 0; i < n - 1; i += 1) {
        const span = xs[i + 1] - xs[i];
        const halves = Math.max(1, Math.round(span / 64));
        const steps = Math.max(10, Math.round(span / 3));
        for (let s = 1; s <= steps; s += 1) {
          const t = s / steps, x = (xs[i] + span * t).toFixed(1);
          const w = sign * amp * Math.sin(Math.PI * halves * t);
          a += `L${x} ${(mid + w).toFixed(1)}`;
          b += `L${x} ${(mid - w).toFixed(1)}`;
        }
        for (let k = 0; k < halves; k += 1) {
          const x = xs[i] + span * (k + 0.5) / halves;
          if (span / halves > 14) rungs.push(<line key={`${i}-${k}`} x1={x} x2={x} y1={mid - amp + 4} y2={mid + amp - 4} />);
        }
        sign *= halves % 2 ? -1 : 1;
      }
    }
    const gap = n > 1 ? (x1 - x0) / (n - 1) : Infinity;
    const r = Math.max(3, Math.min(n > 40 ? 3.5 : n > 20 ? 5 : 6.5, gap * 0.22));
    let lastLabel = -Infinity;
    const years = [];
    sorted.forEach((mark, i) => {
      const year = mark.eventDate.slice(0, 4);
      if (i && sorted[i - 1].eventDate.slice(0, 4) === year) return;
      if (xs[i] - lastLabel < 44) return;
      lastLabel = xs[i];
      years.push(<g key={year} className="genome-strip__year"><line x1={xs[i]} x2={xs[i]} y1={mid + amp + 6} y2={H - 16} /><text x={xs[i]} y={H - 3}>{year}</text></g>);
    });
    body = <>
      {n === 0 ? <path className="genome-strip__future-line" d={`M${pad} ${mid}H${x1 - 10}`} /> : null}
      <g className="genome-strip__rungs">{rungs}</g>
      {b ? <path className="genome-strip__proof" d={b} pathLength="1" /> : null}
      <path className="genome-strip__effort" d={n ? a : `M${pad} ${mid}H${pad + 24}`} pathLength="1" />
      {years}
      {n === 0 ? <circle className="genome-strip__future" cx={x1} cy={mid} r="7" /> : sorted.map((mark, i) => {
        const latest = i === n - 1;
        const state = markState(mark);
        const coin = state === "onchain" && mark.kind === "attendance";
        const cls = `genome-strip__node is-${state}${mark.kind === "winner" ? " is-win" : mark.kind === "staff" || mark.kind === "speaker" ? ` is-${mark.kind}` : ""}${latest ? " is-latest" : ""}`;
        return <g key={mark.id} className={cls} style={{ "--i": Math.min(i, 24) }}>
          {latest ? <circle className="genome-strip__halo" cx={xs[i]} cy={mid} r={r + (coin ? 6 : 5)} /> : null}
          {coin ? <circle className="genome-strip__ring" cx={xs[i]} cy={mid} r={r + 2.25} /> : null}
          <circle cx={xs[i]} cy={mid} r={r} />
        </g>;
      })}
    </>;
  }
  return <div className="genome-strip" ref={ref} aria-hidden="true">
    {width ? <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} focusable="false">{body}</svg> : <div style={{ height: H }} />}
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
        {kinds.map((key) => <button key={key} type="button" className={`chip chip--${key}`} aria-pressed={kind === key} onClick={() => setKind(key)}>
          {key === "winner" ? <Icon name="trophy" /> : null}{t(`passport.kinds.${key}`)} <span className="chip__count">{counts[key]}</span></button>)}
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
    <span className="verdict__seal" aria-hidden="true"><Icon name={clean ? "stellar" : "bang"} className="" /></span>
    <span className="verdict__text">
      <strong>{clean ? t("verify.match") : t("verify.mismatch")}</strong>
      <span>{clean ? t("verify.matchD", { ok, total: report.results.length, when: t("verify.justNow") }) : t("verify.mismatchD", { n: bad })}</span>
      {report.onChainOnly ? <span>{t("verify.onlyChain", { n: report.onChainOnly })}</span> : null}
    </span>
  </div>;
}
