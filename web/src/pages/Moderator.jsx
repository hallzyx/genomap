import React, { useState } from "react";
import { Avatar, Empty, ErrorNote, Icon, PageHeader, Stat, StatRow } from "../ui.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

const host = (link) => { try { return new URL(link).host.replace(/^www\./, ""); } catch { return link; } };

function Request({ request }) {
  const { t, date, ago } = useI18n();
  const { reload } = useSession();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function approve() {
    setBusy(true);
    setError(null);
    try { await api(`/api/moderation/${request.id}/approve`, { body: {} }); await reload(); }
    catch (failure) { setError(failure.code ?? "unknown"); setBusy(false); }
  }
  const isUrl = request.link && /^https?:\/\//i.test(request.link);
  return <article className="request" aria-labelledby={`req-${request.id}`}>
    <header className="request__head">
      <Avatar name={request.name} size="md" />
      <div className="request__title">
        <h2 id={`req-${request.id}`} className="card-title">{request.name}</h2>
        <span className="gm-small"><Icon name="clock" />{t("mod.when")} {ago(request.requestedAt)} · {date(request.requestedAt)}</span>
      </div>
    </header>
    <dl className="request__facts">
      <div><dt className="gm-label">{t("mod.person")}</dt><dd>{request.person}</dd></div>
      <div><dt className="gm-label">{t("mod.email")}</dt><dd><a className="fact-link" href={`mailto:${request.email}`}><Icon name="mail" />{request.email}</a></dd></div>
      <div><dt className="gm-label">{t("mod.link")}</dt><dd>{request.link ? (isUrl
        ? <a className="fact-link" href={request.link} target="_blank" rel="noreferrer noopener"><Icon name="external" />{host(request.link)}</a> : request.link)
        : <span className="gm-small">{t("mod.noLink")}</span>}</dd></div>
      <div className="request__note"><dt className="gm-label">{t("mod.note")}</dt><dd>{request.note ? <blockquote>{request.note}</blockquote> : <span className="gm-small">{t("mod.noNote")}</span>}</dd></div>
    </dl>
    <div className="request__decide">
      <label className="gm-check"><input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} /><span>{t("mod.verified")}</span></label>
      <ErrorNote code={error} />
      <button className="gm-btn gm-btn--primary" type="button" disabled={!checked || busy} onClick={approve}><Icon name="shield" />{busy ? t("auth.working") : t("mod.approve")}</button>
    </div>
  </article>;
}

export function Moderator() {
  const { t, ago } = useI18n();
  const { data } = useSession();
  const { requests } = data;
  const oldest = requests.map((request) => request.requestedAt).sort()[0];
  return <div className="view">
    <PageHeader id="mod-title" kicker={t("mod.title")} title={requests.length ? t("mod.count", { n: requests.length }) : t("mod.none")} lead={t("mod.lead")} />
    <StatRow label={t("mod.title")}>
      <Stat label={t("mod.waiting")} value={requests.length} icon="shield" tone={requests.length ? "blaze" : ""} />
      <Stat label={t("mod.oldest")} value={oldest ? ago(oldest) : "—"} icon="clock" />
    </StatRow>
    {requests.length ? <div className="request-list" aria-labelledby="mod-title">{requests.map((request) => <Request key={request.id} request={request} />)}</div>
      : <Empty icon="check" title={t("mod.none")}>{t("mod.noneD")}</Empty>}
  </div>;
}
