import React, { useEffect, useState } from "react";
import { Avatar, CopyButton, Empty, ErrorNote, Icon, KindTag, Pill, Skeleton, explorer, shortAddress } from "../ui.jsx";
import { Page } from "../Shell.jsx";
import { Passport, TrailStats, VerifyReport } from "../marks.jsx";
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

/** What someone's trail says, in plain words. */
function Facts({ marks }) {
  const { t, ago } = useI18n();
  const rows = ["winner", "staff", "speaker", "attendance"].map((kind) => {
    const list = marks.filter((mark) => mark.kind === kind);
    return list.length ? { kind, n: list.length, latest: list.map((mark) => mark.eventDate).sort().at(-1) } : null;
  }).filter(Boolean);
  if (!rows.length) return null;
  const organizers = new Set(marks.map((mark) => mark.organizer)).size;
  return <section className="panel glance" aria-labelledby="glance-title">
    <h2 id="glance-title" className="card-title">{t("validate.summary")}</h2>
    <ul className="facts">
      {rows.map(({ kind, n, latest }) => (
        <li key={kind}><KindTag kind={kind} plain /><span><b>{t(`validate.facts.${kind}`, { n })}</b><span className="gm-small"> · {t("validate.latest")} {ago(latest)}</span></span></li>
      ))}
    </ul>
    <p className="gm-small glance__foot"><Icon name="shield" />{t("validate.signedBy", { n: organizers })}</p>
  </section>;
}

function MiniTrail({ marks }) {
  const shown = marks.slice(0, 9).reverse();
  return <div className="gm-minitrail" aria-hidden="true">
    {shown.map((mark, index) => <React.Fragment key={mark.id}>
      {index ? <i /> : null}
      <span className={`gm-node gm-node--${mark.status === "confirmed" ? "onchain" : "verified"}`} />
    </React.Fragment>)}
  </div>;
}

export function Profile({ query, token }) {
  const { t, lang } = useI18n();
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [verify, setVerify] = useState({ busy: false, report: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, data: null, error: null });
    setVerify({ busy: false, report: null, error: null });
    const path = token ? `/api/public/${encodeURIComponent(token)}` : `/api/validate/${encodeURIComponent(query)}`;
    api(path, { signal: controller.signal })
      .then((result) => setState({ loading: false, data: { ...result, wallet: result.wallet ?? result.address }, error: null }))
      .catch((error) => { if (error.name !== "AbortError") setState({ loading: false, data: null, error: error.code ?? "unknown" }); });
    return () => controller.abort();
  }, [query, token]);

  async function check() {
    const target = state.data.wallet ?? state.data.username;
    setVerify({ busy: true, report: null, error: null });
    try { setVerify({ busy: false, report: await api(`/api/validate/${encodeURIComponent(target)}/verify`), error: null }); }
    catch (failure) { setVerify({ busy: false, report: null, error: failure.code ?? "unknown" }); }
  }

  const { loading, data, error } = state;
  if (loading) return <Page>
    <div className="profile-skeleton" role="status" aria-label={t("validate.loading")}>
      <div className="gm-skel" style={{ height: 180, borderRadius: 32 }} />
      <div className="skeleton-grid"><div className="gm-skel" style={{ height: 96 }} /><div className="gm-skel" style={{ height: 96 }} /></div>
      <div className="skeleton-grid"><Skeleton card lines={4} /><Skeleton card lines={4} /></div>
    </div>
  </Page>;
  if (error) return <Page narrow>
    <div className="view-stack">
      {error === "profile_missing" ? <Empty level={1} title={t("validate.noTrail")}>{t("validate.notFound", { q: query ?? "" })}</Empty> : <ErrorNote code={error} />}
      <div className="stack">
        <span className="gm-label">{t("validate.again")}</span>
        <SearchBar initial={query ?? ""} />
      </div>
    </div>
  </Page>;

  const marks = data.credentials;
  const network = data.network;
  const confirmed = marks.filter((mark) => mark.status === "confirmed").length;
  return <Page>
    <div className="profile" key={lang + (query ?? token)}>
      <section className="profile-hero gm-topo gm-reveal" aria-labelledby="profile-name">
        <div className="profile-hero__id">
          <Avatar name={data.name} size="xl" />
          <div className="profile-hero__text">
            <span className="gm-label">{t("validate.publicTrail")}</span>
            <h1 id="profile-name" className="profile-hero__name">{data.name}</h1>
            <div className="id-hero__meta">
              {data.username ? <span className="handle">@{data.username}</span> : null}
              {data.wallet ? <span className="wallet-chip">
                <Icon name="lock" /><a href={explorer(network, "account", data.wallet)} target="_blank" rel="noreferrer noopener" title={data.wallet}>{shortAddress(data.wallet)}</a>
                <CopyButton text={data.wallet} className="icon-btn" />
              </span> : <span className="gm-small">{t("validate.noWallet")}</span>}
              {marks.length ? <Pill state={confirmed ? "onchain" : "verified"}>{`${confirmed}/${marks.length} ${t("mark.onchain")}`}</Pill> : null}
            </div>
          </div>
        </div>
        {marks.length ? <MiniTrail marks={marks} /> : null}
        <div className="profile-hero__actions">
          <CopyButton text={location.href} label={t("validate.share")} icon="share" className="gm-btn gm-btn--secondary gm-btn--sm" />
        </div>
      </section>

      {verify.report || verify.error ? <section className="panel" aria-labelledby="verify-title">
        <div className="section-head"><h2 id="verify-title" className="section-title">{t("verify.title")}</h2><span className="gm-small">{t("verify.stellarWins")}</span></div>
        <VerifyReport {...verify} marks={marks} onAgain={check} />
      </section> : data.wallet && marks.length ? <div className="verify-cta">
        <span className="verify__seal" aria-hidden="true"><Icon name="knot" className="" /></span>
        <div><strong>{t("validate.verifyTitle")}</strong><span className="gm-small">{t("validate.verifyLead")}</span></div>
        <button type="button" className="gm-btn gm-btn--primary" onClick={check} disabled={verify.busy}><Icon name="refresh" />{verify.busy ? t("verify.checking") : t("validate.check")}</button>
      </div> : null}

      {marks.length ? <>
        <div className="profile__summary">
          <TrailStats marks={marks} />
          <Facts marks={marks} />
        </div>
        <Passport marks={marks} network={network} title={t("validate.trail")} titleId="vt" />
      </> : <Empty title={t("validate.noMarks")} />}

      <div className="profile__foot">
        <SearchBar compact />
        <Link className="gm-link gm-small" to="/validate">← {t("nav.validate")}</Link>
      </div>
    </div>
  </Page>;
}
