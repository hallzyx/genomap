import React, { useState } from "react";
import { Avatar, Empty, ErrorNote, Icon, PageHeader } from "../ui.jsx";
import { ListGroup, ListRow, Sheet, useToast } from "../kit.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

const host = (link) => { try { return new URL(link).host.replace(/^www\./, ""); } catch { return link; } };

/** One request, reviewed in a sheet: the facts, the outside check, then Approve. */
function ReviewSheet({ request, position, total, onClose, onApproved }) {
  const { t, date, ago } = useI18n();
  const { reload } = useSession();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function approve() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/moderation/${request.id}/approve`, { body: {} });
      await reload();
      setChecked(false);
      setBusy(false);
      onApproved(request);
    } catch (failure) { setError(failure.code ?? "unknown"); setBusy(false); }
  }
  const isUrl = request?.link && /^https?:\/\//i.test(request.link);
  return <Sheet open={Boolean(request)} onClose={onClose} title={request?.name ?? ""} kicker={request ? t("mod.position", { n: position, total }) : ""}
    footer={request ? <button className="gm-btn gm-btn--primary gm-btn--block" type="button" disabled={!checked || busy} onClick={approve}>
      <Icon name="shield" />{busy ? t("auth.working") : t("mod.approve")}</button> : null}>
    {request ? <div className="sheet-stack" key={request.id}>
      <dl className="facts-dl">
        <div><dt>{t("mod.person")}</dt><dd>{request.person}</dd></div>
        <div><dt>{t("mod.when")}</dt><dd>{ago(request.requestedAt)} · {date(request.requestedAt)}</dd></div>
        <div><dt>{t("mod.email")}</dt><dd><a className="fact-link" href={`mailto:${request.email}`}><Icon name="mail" />{request.email}</a></dd></div>
        <div><dt>{t("mod.link")}</dt><dd>{request.link ? (isUrl
          ? <a className="fact-link" href={request.link} target="_blank" rel="noreferrer noopener"><Icon name="external" />{host(request.link)}</a> : request.link)
          : <span className="gm-small">{t("mod.noLink")}</span>}</dd></div>
      </dl>
      <section className="block" aria-labelledby="note-title">
        <h3 id="note-title" className="block__title">{t("mod.note")}</h3>
        {request.note ? <blockquote className="quote">{request.note}</blockquote> : <p className="gm-small">{t("mod.noNote")}</p>}
      </section>
      <div className="decide">
        <p className="gm-small">{t("mod.lead")}</p>
        <label className="gm-check"><input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} /><span>{t("mod.verified")}</span></label>
      </div>
      <ErrorNote code={error} />
    </div> : null}
  </Sheet>;
}

/** The queue: one row per organizer waiting, oldest first. Review happens one at a time. */
export function Moderator() {
  const { t, ago } = useI18n();
  const toast = useToast();
  const { data } = useSession();
  const requests = [...data.requests].sort((a, b) => (a.requestedAt < b.requestedAt ? -1 : 1));
  const [openId, setOpenId] = useState(null);
  const index = requests.findIndex((request) => request.id === openId);
  const open = index >= 0 ? requests[index] : null;
  return <div className="view view--narrow">
    <PageHeader id="mod-title" kicker={t("mod.title")} title={requests.length ? t("mod.count", { n: requests.length }) : t("mod.none")}
      lead={requests.length ? t("mod.oldestLine", { when: ago(requests[0].requestedAt) }) : null}
      actions={requests.length ? <button type="button" className="gm-btn gm-btn--primary gm-btn--sm" onClick={() => setOpenId(requests[0].id)}>{t("mod.start")}</button> : null} />
    {requests.length ? <ListGroup label={t("mod.title")}>
      {requests.map((request) => <ListRow key={request.id} onClick={() => setOpenId(request.id)} lead={<Avatar name={request.name} size="sm" />}
        title={request.name} meta={`${request.person} · ${ago(request.requestedAt)}`} />)}
    </ListGroup> : <Empty icon="check" title={t("mod.noneTitle")}>{t("mod.noneD")}</Empty>}
    <ReviewSheet request={open} position={index + 1} total={requests.length} onClose={() => setOpenId(null)}
      onApproved={(done) => {
        toast(t("mod.approvedToast", { name: done.name }));
        const rest = requests.filter((request) => request.id !== done.id);
        setOpenId(rest[0]?.id ?? null);
      }} />
  </div>;
}
