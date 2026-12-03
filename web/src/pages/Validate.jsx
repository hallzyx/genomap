import React, { useEffect, useState } from "react";
import { Avatar, CopyButton, Empty, ErrorNote, Icon, Skeleton, shortAddress } from "../ui.jsx";
import { Sheet } from "../kit.jsx";
import { Page } from "../Shell.jsx";
import { Passport, VerifyReport, VerifyVerdict } from "../marks.jsx";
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

/** What someone's trail says, in plain words: one short line per kind, no boxes. */
function Summary({ marks }) {
  const { t } = useI18n();
  const rows = ["winner", "speaker", "staff", "attendance"].map((kind) => {
    const n = marks.filter((mark) => mark.kind === kind).length;
    return n ? t(`validate.facts.${kind}`, { n }) : null;
  }).filter(Boolean);
  const organizers = new Set(marks.map((mark) => mark.organizer)).size;
  return <div className="summary">
    <p className="summary__line">{rows.join(" · ")}</p>
    <p className="gm-small summary__by"><Icon name="shield" />{t("validate.signedBy", { n: organizers })}</p>
  </div>;
}

export function Profile({ query, token }) {
  const { t, lang } = useI18n();
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [verify, setVerify] = useState({ busy: false, report: null, error: null });
  const [details, setDetails] = useState(false);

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
  if (loading) return <Page narrow>
    <div className="profile-skeleton" role="status" aria-label={t("validate.loading")}>
      <div className="gm-skel" style={{ height: 200, borderRadius: 28 }} />
      <Skeleton lines={2} />
      <Skeleton card lines={3} />
    </div>
  </Page>;
  if (error) return <Page narrow>
    <div className="view">
      {error === "profile_missing" ? <Empty level={1} title={t("validate.noTrail")}>{t("validate.notFound", { q: query ?? "" })}</Empty> : <ErrorNote code={error} />}
      <div className="stack">
        <span className="gm-label">{t("validate.again")}</span>
        <SearchBar initial={query ?? ""} />
      </div>
    </div>
  </Page>;

  const marks = data.credentials;
  const network = data.network;
  const canCheck = Boolean(data.wallet && marks.length);
  return <Page narrow>
    <div className="profile" key={lang + (query ?? token)}>
      <section className="profile-hero gm-topo" aria-labelledby="profile-name">
        <div className="profile-hero__id">
          <Avatar name={data.name} size="xl" />
          <div className="profile-hero__text">
            <span className="profile-hero__kicker">{t("validate.publicTrail")}</span>
            <h1 id="profile-name" className="profile-hero__name">{data.name}</h1>
            <div className="id-hero__meta">
              {data.username ? <span className="handle">@{data.username}</span> : null}
              {data.wallet ? <span className="wallet-chip" title={data.wallet}>
                <Icon name="lock" /><span>{shortAddress(data.wallet)}</span>
                <CopyButton text={data.wallet} className="icon-btn" />
              </span> : <span className="gm-small">{t("validate.noWallet")}</span>}
            </div>
          </div>
        </div>
        <div className="profile-hero__verify">
          {verify.report ? <>
            <VerifyVerdict report={verify.report} />
            <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={() => setDetails(true)}>{t("validate.seeDetails")}</button>
          </> : verify.error ? <VerifyReport {...verify} marks={marks} onAgain={check} />
            : canCheck ? <>
              <p className="profile-hero__ask"><b>{t("validate.verifyTitle")}</b> {t("validate.verifyLead")}</p>
              <button type="button" className="gm-btn gm-btn--primary" onClick={check} disabled={verify.busy}><Icon name="knot" />{verify.busy ? t("verify.checking") : t("validate.check")}</button>
            </> : null}
        </div>
        <CopyButton text={location.href} label={t("validate.share")} icon="share" className="gm-btn gm-btn--soft gm-btn--sm profile-hero__share" />
      </section>

      {marks.length ? <>
        <Summary marks={marks} />
        <Passport marks={marks} network={network} title={t("validate.trail")} titleId="vt" />
      </> : <Empty title={t("validate.noMarks")} />}

      <Link className="gm-link gm-small profile__again" to="/validate">{t("validate.someoneElse")}</Link>
    </div>
    <Sheet open={details} onClose={() => setDetails(false)} title={t("verify.title")} kicker={t("validate.check")}>
      <VerifyReport {...verify} marks={marks} onAgain={check} />
    </Sheet>
  </Page>;
}
