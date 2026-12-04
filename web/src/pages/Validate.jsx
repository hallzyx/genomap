import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { CopyButton, Empty, ErrorNote, Icon, KIND_ICON, explorer, shortAddress, shortHash, useCopy } from "../ui.jsx";
import { Sheet } from "../kit.jsx";
import { Page } from "../Shell.jsx";
import { GenomeAvatar, GenomeStrip, KINDS, MarkSheet, Spine, StateGlyph, VerifyReport, VerifyVerdict, genomeSeed, markState } from "../marks.jsx";
import { Link, navigate } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";

export function Validate() {
  const { t } = useI18n();
  return <Page narrow>
    <section className="validate-intro gm-topo">
      <span className="gm-label hero__eyebrow"><span className="gm-node" /><span>{t("nav.validate")}</span></span>
      <h1 className="gm-h1 validate-intro__title">{t("validate.title")}</h1>
      <p className="gm-lede">{t("validate.lead")}</p>
      <SearchBar />
      <ul className="validate-points">
        {["p1", "p2", "p3"].map((key) => <li key={key}><Icon name={{ p1: "search", p2: "knot", p3: "lock" }[key]} className="icon" /><span>{t(`validate.${key}`)}</span></li>)}
      </ul>
    </section>
  </Page>;
}

export function SearchBar({ initial = "", compact = false }) {
  const { t } = useI18n();
  return <form className={`gm-search${compact ? " gm-search--compact" : ""}`} role="search" onSubmit={(event) => {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q")).trim().replace(/^@/, "");
    if (query) navigate(`/v/${encodeURIComponent(query)}`);
  }}>
    <Icon name="search" className="icon gm-search__icon" />
    <input className="gm-input gm-input--mono" name="q" defaultValue={initial} placeholder={t("validate.placeholder")} aria-label={t("validate.title")}
      autoComplete="off" autoCapitalize="none" spellCheck="false" required />
    <button className={`gm-btn gm-btn--primary${compact ? " gm-btn--sm" : ""}`}>{t("validate.go")}</button>
  </form>;
}

/* ==========================================================================
   Public profile (/v/:handle, /p/:token): the builder's own credential.
   One card says who this is and how much of it is proven; the helix trail below
   holds every mark, grouped by year, each one opening in place.
   ========================================================================== */

/** Sets the tab title and description while a profile is on screen. */
function useProfileMeta(data) {
  const { t, lang } = useI18n();
  useEffect(() => {
    if (!data) return undefined;
    const name = data.username ? `${data.name} (@${data.username})` : data.name;
    document.title = t("validate.docTitle", { name });
    let meta = document.querySelector('meta[name="description"]');
    const created = !meta;
    if (created) { meta = document.createElement("meta"); meta.name = "description"; document.head.append(meta); }
    const previous = meta.content;
    meta.content = t("validate.docDesc", { name: data.name, n: data.credentials.length });
    return () => { document.title = "Genomap"; if (created) meta.remove(); else meta.content = previous; };
  }, [data, lang]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Share on phones (native sheet); copy the link everywhere else. */
function ShareButton({ name }) {
  const { t } = useI18n();
  const [copied, copy] = useCopy();
  async function share() {
    const url = location.href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: t("validate.shareText", { name }), url }); return; }
      catch (error) { if (error?.name === "AbortError") return; }
    }
    copy(url);
  }
  return <button type="button" className={`gm-btn gm-btn--soft pf-share${copied ? " is-copied" : ""}`} onClick={share} aria-live="polite">
    <Icon name={copied ? "check" : "share"} />{copied ? t("validate.sharedCopied") : t("validate.shareShort")}
  </button>;
}

function profileStats(marks) {
  const sorted = [...marks].sort((a, b) => (a.eventDate < b.eventDate ? -1 : 1));
  const orgs = new Map();
  for (const mark of marks) {
    const entry = orgs.get(mark.organizer) ?? { name: mark.organizer, n: 0, wins: 0 };
    entry.n += 1;
    if (mark.kind === "winner") entry.wins += 1;
    orgs.set(mark.organizer, entry);
  }
  return {
    total: marks.length,
    wins: marks.filter((mark) => mark.kind === "winner").length,
    onchain: marks.filter((mark) => mark.status === "confirmed").length,
    orgs: [...orgs.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)),
    first: sorted[0]?.eventDate ?? null,
    last: sorted[sorted.length - 1]?.eventDate ?? null,
  };
}

/** The trust seal next to the name. It only claims what the data shows. */
function Seal({ stats, report, hasWallet }) {
  const { t } = useI18n();
  if (report) {
    const clean = report.results.every((row) => row.status !== "missing_on_chain") && !report.onChainOnly;
    if (clean) return <span className="pf-seal pf-seal--onchain"><span className="pf-seal__knot"><Icon name="knot" className="" /></span>{t("validate.seal.match")}</span>;
  }
  if (stats.onchain) return <span className="pf-seal pf-seal--onchain"><span className="pf-seal__knot"><Icon name="knot" className="" /></span>{t("validate.seal.onchain", { ok: stats.onchain, n: stats.total })}</span>;
  if (stats.total) return <span className="pf-seal pf-seal--signed"><span className="pf-seal__knot"><Icon name="check" className="" /></span>{t("validate.seal.signed")}</span>;
  return hasWallet ? null : <span className="gm-small pf-nowallet">{t("validate.noWallet")}</span>;
}

/** The credential: identity, proof at a glance, the genome, and the one action. */
function Credential({ data, stats, verify, onCheck, onDetails }) {
  const { t, lang, ago } = useI18n();
  const marks = data.credentials;
  const seed = genomeSeed(data.wallet ?? data.username ?? data.name);
  const month = (iso) => new Intl.DateTimeFormat(lang === "es" ? "es-419" : "en", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
  const canCheck = Boolean(data.wallet && marks.length);
  const cells = [
    ["marks", stats.total, t("validate.stat.marks", { n: stats.total })],
    ["wins", stats.wins, t("validate.stat.wins", { n: stats.wins })],
    ["onchain", stats.onchain, t("validate.stat.onchain")],
    ["orgs", stats.orgs.length, t("validate.stat.orgs", { n: stats.orgs.length })],
  ];
  return <section className="pf-card" aria-labelledby="profile-name">
    <div className="pf-card__band">
      <span className="pf-card__brand"><Icon name="knot" />{t("validate.band")}</span>
      <span>{data.network ? t(`validate.net.${data.network === "testnet" ? "testnet" : "public"}`) : "Genomap"}</span>
    </div>
    <div className="pf-card__main gm-topo">
      <div className="pf-id">
        <GenomeAvatar seed={seed} marks={marks.length} kinds={KINDS.filter((kind) => marks.some((mark) => mark.kind === kind))} />
        <div className="pf-id__text">
          <h1 id="profile-name" className="pf-id__name">{data.name}</h1>
          <div className="pf-id__meta">
            {data.username ? <span className="pf-id__handle">@{data.username}</span> : null}
            {data.wallet ? <span className="wallet-chip pf-wallet" title={data.wallet}>
              <Icon name="lock" /><span>{shortAddress(data.wallet)}</span>
              <CopyButton text={data.wallet} className="icon-btn" />
            </span> : null}
          </div>
          <Seal stats={stats} report={verify.report} hasWallet={Boolean(data.wallet)} />
        </div>
      </div>
      {marks.length ? <dl className="pf-stats">
        {cells.map(([key, value, label]) => <div key={key} className={`pf-stat pf-stat--${key}${value ? " is-some" : ""}`}>
          <dt>{label}</dt><dd>{value}</dd>
        </div>)}
      </dl> : null}
    </div>
    <div className="pf-card__genome">
      <GenomeStrip marks={marks} />
      {marks.length ? <div className="pf-genome__foot">
        <p className="pf-genome__since">{t("validate.since", { when: month(stats.first) })} · {t("validate.latestMark", { when: ago(stats.last) })}</p>
        <ul className="pf-legend" aria-hidden="true">
          {stats.wins ? <li><i className="pf-legend__dot is-win" />{t("validate.legend.win")}</li> : null}
          {marks.some((mark) => mark.kind === "staff") ? <li><i className="pf-legend__dot is-staff" />{t("passport.kinds.staff")}</li> : null}
          {marks.some((mark) => mark.kind === "speaker") ? <li><i className="pf-legend__dot is-speaker" />{t("passport.kinds.speaker")}</li> : null}
          {stats.onchain ? <li><i className="pf-legend__dot is-onchain" />{t("validate.legend.onchain")}</li> : null}
          {stats.onchain < stats.total ? <li><i className="pf-legend__dot is-verified" />{t("validate.legend.signed")}</li> : null}
          <li><i className="pf-legend__dot is-latest" />{t("validate.legend.latest")}</li>
        </ul>
      </div> : <div className="pf-empty">
        <h2 className="pf-empty__title">{t("validate.emptyTitle")}</h2>
        <p className="pf-empty__text">{t("validate.emptyD", { name: data.name.split(" ")[0] })}</p>
      </div>}
    </div>
    <div className="pf-card__actions">
      {verify.report ? <div className="pf-verdict">
        <VerifyVerdict report={verify.report} compact />
        <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={onDetails}>{t("validate.seeDetails")}</button>
      </div> : verify.error ? <VerifyReport {...verify} marks={marks} onAgain={onCheck} />
        : canCheck ? <div className="pf-ask">
          <p className="pf-ask__text"><b>{t("validate.verifyTitle")}</b> {t("validate.verifyLead")}</p>
          <button type="button" className="gm-btn gm-btn--primary" onClick={onCheck} disabled={verify.busy}><Icon name="knot" />{verify.busy ? t("verify.checking") : t("validate.check")}</button>
        </div> : null}
      <ShareButton name={data.name} />
    </div>
  </section>;
}

/** One mark in the trail: a compact row that opens in place. */
function TrailRow({ mark, network, open, onToggle, result, canCheck, busy, onCheck, onPass }) {
  const { t, date } = useI18n();
  const id = useId();
  const state = markState(mark);
  const tick = result === "match" ? ["ok", "check", t("verify.match")] : result === "missing_on_chain" ? ["miss", "bang", t("verify.missing")] : result ? ["wait", null, t("verify.local")] : null;
  return <div className={`tl-row tl-row--${mark.kind}${open ? " is-open" : ""}${result === "missing_on_chain" ? " is-mismatch" : ""}`}>
    <button type="button" className="tl-row__btn" aria-expanded={open} aria-controls={id} onClick={onToggle}>
      <span className={`kind-dot kind-dot--${mark.kind}`} aria-hidden="true"><Icon name={KIND_ICON[mark.kind] ?? "pin"} /></span>
      <span className="tl-row__text">
        <span className="tl-row__title">{mark.title}</span>
        <span className="tl-row__meta">{t(`mark.${mark.kind}`)} · {mark.organizer} · {date(mark.eventDate)}</span>
      </span>
      <span className="tl-row__state">{tick ? <span className={`gm-tick gm-tick--${tick[0]}`} title={tick[2]}>{tick[1] ? <Icon name={tick[1]} className="" /> : null}<span className="gm-sr">{tick[2]}</span></span> : null}<StateGlyph state={state} /></span>
      <Icon name="chevron" className="icon tl-row__chev" />
    </button>
    <div id={id} className="tl-row__body" hidden={!open}>
      <p className="tl-row__explain">{t(`mark.explain.${state}.body`)}</p>
      <dl className="tl-facts">
        <div><dt>{t("mark.signedBy")}</dt><dd>{mark.organizer}</dd></div>
        <div><dt>{t("mark.date")}</dt><dd><time dateTime={mark.eventDate}>{date(mark.eventDate)}</time></dd></div>
        <div><dt>{t("mark.proof")}</dt><dd className="tl-facts__mono" title={mark.commitment}>#{mark.commitment.slice(0, 8).toUpperCase()}</dd></div>
        <div><dt>Stellar</dt><dd>{mark.hash
          ? <a className="gm-link tl-facts__mono" href={explorer(network, "tx", mark.hash)} target="_blank" rel="noreferrer noopener">{shortHash(mark.hash)}<Icon name="external" /><span className="gm-sr"> ({t("mark.tx")})</span></a>
          : <span className="tl-facts__muted">{t("mark.notYet")}</span>}</dd></div>
        {tick ? <div><dt>{t("validate.checked")}</dt><dd>{tick[2]}</dd></div> : null}
      </dl>
      <div className="tl-row__actions">
        <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={() => onPass(mark)}><Icon name="ticket" />{t("validate.openPass")}</button>
        {!result && canCheck && mark.hash ? <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={onCheck} disabled={busy}><Icon name="knot" />{busy ? t("verify.checking") : t("validate.check")}</button> : null}
      </div>
    </div>
  </div>;
}

/** The helix trail, newest first, grouped by year, with an optional filter by kind. */
function ProfileTrail({ marks, network, report, canCheck, busy, onCheck }) {
  const { t, lang } = useI18n();
  const [kind, setKind] = useState("all");
  const [open, setOpen] = useState(() => new Set());
  const [pass, setPass] = useState(null);
  const listRef = useRef(null);
  const counts = useMemo(() => Object.fromEntries(KINDS.map((key) => [key, marks.filter((mark) => mark.kind === key).length])), [marks]);
  const kinds = KINDS.filter((key) => counts[key]);
  const shown = kind === "all" ? marks : marks.filter((mark) => mark.kind === kind);
  const results = useMemo(() => new Map(report?.results.map((row) => [row.id, row.status]) ?? []), [report]);
  const groups = useMemo(() => {
    const byYear = new Map();
    for (const mark of shown) {
      const year = mark.eventDate.slice(0, 4);
      if (!byYear.has(year)) byYear.set(year, []);
      byYear.get(year).push(mark);
    }
    return [...byYear.entries()];
  }, [shown]);
  const toggle = (id) => setOpen((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  let index = 0;
  return <section className="pf-trail" aria-labelledby="pf-trail-title">
    <div className="pf-trail__bar">
      <h2 id="pf-trail-title" className="pf-h2">{t("validate.trail")}</h2>
      {kinds.length > 1 ? <div className="filter-chips" role="group" aria-label={t("passport.filter")}>
        <button type="button" className="chip" aria-pressed={kind === "all"} onClick={() => setKind("all")}>{t("passport.all")} <span className="chip__count">{marks.length}</span></button>
        {kinds.map((key) => <button key={key} type="button" className={`chip chip--${key}`} aria-pressed={kind === key} onClick={() => setKind(key)}>
          {key === "winner" ? <Icon name="trophy" /> : null}{t(`passport.kinds.${key}`)} <span className="chip__count">{counts[key]}</span></button>)}
      </div> : null}
    </div>
    <div className="gm-trail-wrap tl-wrap" key={`${kind}-${lang}`}>
      <ol className="gm-trail tl" ref={listRef} aria-labelledby="pf-trail-title">
        {groups.map(([year, list]) => <React.Fragment key={year}>
          <li className="tl-year">
            <h3 className="tl-year__label">{year}</h3>
            <span className="tl-year__count">{t("organizer.marksCount", { n: list.length })}{list.some((mark) => mark.kind === "winner") ? <> · <span className="tl-year__win"><Icon name="trophy" />{(() => { const n = list.filter((mark) => mark.kind === "winner").length; return `${n} ${t("passport.winsN", { n })}`; })()}</span></> : null}</span>
          </li>
          {list.map((mark) => {
            const state = markState(mark);
            index += 1;
            return <li key={mark.id} className="tl-item" style={{ "--i": Math.min(index, 12) }}>
              <span className={`gm-node gm-node--${state}`} />
              <TrailRow mark={mark} network={network} open={open.has(mark.id)} onToggle={() => toggle(mark.id)}
                result={report ? results.get(mark.id) ?? "local_only" : null} canCheck={canCheck} busy={busy} onCheck={onCheck} onPass={setPass} />
            </li>;
          })}
        </React.Fragment>)}
      </ol>
      <Spine listRef={listRef} count={shown.length} />
    </div>
    <MarkSheet mark={pass} network={network} onClose={() => setPass(null)} />
  </section>;
}

/** Who vouched for this trail, and how to check it yourself. */
function Aside({ stats }) {
  const { t } = useI18n();
  return <aside className="pf-aside">
    {stats.orgs.length ? <section className="pf-block" aria-labelledby="pf-orgs">
      <h2 id="pf-orgs" className="pf-h2">{t("validate.orgsTitle")}</h2>
      <p className="pf-block__lead">{t("validate.orgsLead")}</p>
      <ul className="pf-orgs">
        {stats.orgs.map((org) => <li key={org.name}>
          <span className="pf-orgs__seal" aria-hidden="true"><Icon name="shield" /></span>
          <span className="pf-orgs__name">{org.name}</span>
          <span className="pf-orgs__n">{t("organizer.marksCount", { n: org.n })}{org.wins ? <> · <span className="tl-year__win"><Icon name="trophy" />{org.wins}</span></> : null}</span>
        </li>)}
      </ul>
    </section> : null}
    <section className="pf-block" aria-labelledby="pf-how">
      <h2 id="pf-how" className="pf-h2">{t("validate.how.title")}</h2>
      <ol className="pf-how">
        {stats.total ? <><li>{t("validate.how.s1")}</li><li>{t("validate.how.s2")}</li></> : null}
        <li>{t("validate.how.s3")}</li>
      </ol>
      <div className="pf-block__links">
        <Link className="gm-link gm-small" to="/validate">{t("validate.someoneElse")}</Link>
        <Link className="gm-link gm-small" to="/developers">{t("nav.developers")}</Link>
      </div>
    </section>
  </aside>;
}

function ProfileSkeleton() {
  const { t } = useI18n();
  return <div className="pf pf--loading" role="status" aria-label={t("validate.loading")}>
    <div className="pf-card">
      <div className="pf-card__band"><span className="gm-skel" style={{ width: 120, height: 10 }} /></div>
      <div className="pf-card__main">
        <div className="pf-id"><span className="gm-skel pf-skel-tile" /><div className="pf-id__text" style={{ flex: 1 }}><span className="gm-skel" style={{ height: 34, width: "60%" }} /><span className="gm-skel" style={{ height: 14, width: "40%" }} /></div></div>
      </div>
      <div className="pf-card__genome"><span className="gm-skel" style={{ height: 40 }} /></div>
    </div>
    <div className="pf-skel-rows">{[0, 1, 2].map((key) => <span key={key} className="gm-skel" style={{ height: 64, borderRadius: 18 }} />)}</div>
  </div>;
}

export function Profile({ query, token }) {
  const { t, lang } = useI18n();
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [verify, setVerify] = useState({ busy: false, report: null, error: null });
  const [details, setDetails] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, data: null, error: null });
    setVerify({ busy: false, report: null, error: null });
    const path = token ? `/api/public/${encodeURIComponent(token)}` : `/api/validate/${encodeURIComponent(query)}`;
    api(path, { signal: controller.signal })
      .then((result) => setState({ loading: false, data: { ...result, wallet: result.wallet ?? result.address }, error: null }))
      .catch((error) => { if (error.name !== "AbortError") setState({ loading: false, data: null, error: error.code ?? "unknown" }); });
    return () => controller.abort();
  }, [query, token, attempt]);
  useProfileMeta(state.data);

  async function check() {
    const target = state.data.wallet ?? state.data.username;
    setVerify({ busy: true, report: null, error: null });
    try { setVerify({ busy: false, report: await api(`/api/validate/${encodeURIComponent(target)}/verify`), error: null }); }
    catch (failure) { setVerify({ busy: false, report: null, error: failure.code ?? "unknown" }); }
  }

  const { loading, data, error } = state;
  if (loading) return <Page><ProfileSkeleton /></Page>;
  if (error) return <Page narrow>
    <div className="pf-missing gm-topo">
      {error === "profile_missing" ? <Empty level={1} title={t("validate.missingTitle")}>{t("validate.notFound", { q: query ?? "" })}</Empty>
        : <>
          <ErrorNote code={error} />
          <button type="button" className="gm-btn gm-btn--soft gm-btn--sm pf-missing__retry" onClick={() => setAttempt((n) => n + 1)}><Icon name="refresh" />{t("common.retry")}</button>
        </>}
      <div className="pf-missing__search">
        <span className="gm-label">{t("validate.again")}</span>
        <SearchBar initial={query ?? ""} />
      </div>
    </div>
  </Page>;

  const marks = data.credentials;
  const stats = profileStats(marks);
  return <Page>
    <div className={`pf${marks.length ? "" : " pf--empty"}`} key={lang + (query ?? token)}>
      <Credential data={data} stats={stats} verify={verify} onCheck={check} onDetails={() => setDetails(true)} />
      <div className="pf-body">
        {marks.length ? <ProfileTrail marks={marks} network={data.network} report={verify.report}
          canCheck={Boolean(data.wallet)} busy={verify.busy} onCheck={check} /> : null}
        <Aside stats={stats} />
      </div>
    </div>
    <Sheet open={details} onClose={() => setDetails(false)} title={t("verify.title")} kicker={t("validate.check")}>
      <VerifyReport {...verify} marks={marks} onAgain={check} />
    </Sheet>
  </Page>;
}
