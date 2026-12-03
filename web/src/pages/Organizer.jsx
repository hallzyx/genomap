import React, { useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Empty, ErrorNote, Icon, KIND_ICON, KindTag, PageHeader, Pill, Segmented, Stat, StatRow, explorer, groupCode, shortHash } from "../ui.jsx";
import { QrScanner } from "../lib/scanner.jsx";
import { markState } from "../marks.jsx";
import { Link, navigate } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

const KINDS = ["attendance", "winner", "staff", "speaker"];
const today = () => new Date().toISOString().slice(0, 10);
const EVENT_KEY = "gm-event";

/** The event that is "open in check-in", remembered between the Events and Check-in views. */
function useOpenEvent(events) {
  const read = () => { try { return localStorage.getItem(EVENT_KEY); } catch { return null; } };
  const [id, setId] = useState(read);
  const choose = (value) => { try { localStorage.setItem(EVENT_KEY, value); } catch { /* fine */ } setId(value); };
  const event = events.find((item) => item.id === id) ?? events[0] ?? null;
  return [event, choose];
}

export function FormatTag({ format }) {
  const { t } = useI18n();
  if (!format) return null;
  return <span className="format-tag"><Icon name={format === "online" ? "globe" : "pin"} />{t(`organizer.format.${format}`)}</span>;
}

/** Anchoring state per mark, shared by the check-in list. */
function useAnchoring() {
  const { reload } = useSession();
  const [anchoring, setAnchoring] = useState({}); // id -> "pending" | "failed" | "needs-wallet"
  async function anchor(id) {
    setAnchoring((state) => ({ ...state, [id]: "pending" }));
    try {
      await api(`/api/credentials/${id}/anchor`, { body: {} });
      setAnchoring((state) => { const { [id]: _done, ...rest } = state; return rest; });
      await reload();
      return true;
    } catch (failure) {
      setAnchoring((state) => ({ ...state, [id]: failure.code === "wallet_required" ? "needs-wallet" : "failed" }));
      return false;
    }
  }
  return [anchoring, anchor];
}

/** One signed mark in the door list: who, what, where it stands on Stellar. */
function SignedRow({ mark, network, flags, action, fresh }) {
  const { t, date } = useI18n();
  const state = markState(mark, flags);
  return <li className={`signed-row${fresh ? " is-new" : ""}`}>
    <Avatar name={mark.learnerName} size="sm" />
    <div className="signed-row__who">
      <b>{mark.learnerName}</b>
      <span className="gm-small"><KindTag kind={mark.kind} plain /> · {date(mark.issuedAt)}</span>
      {state === "failed" ? <span className="signed-row__note" role="alert">{flags.needsWallet ? t("mark.needsWallet") : t("mark.failedD")}</span> : null}
    </div>
    <div className="signed-row__state">
      <Pill state={state} />
      {mark.hash ? <a className="pass__link" href={explorer(network, "tx", mark.hash)} target="_blank" rel="noreferrer noopener"><span className="pass__mono">{shortHash(mark.hash)}</span><Icon name="external" /><span className="gm-sr">{t("mark.tx")}</span></a> : null}
      {action}
    </div>
  </li>;
}

/** Check-in: one job. Pick the event, scan or type the builder's code, sign. */
export function OrganizerCheckin() {
  const { t, date } = useI18n();
  const { data, reload } = useSession();
  const { events, credentials, chainEnabled, chainNetwork, profile } = data;
  const issued = useMemo(() => credentials.filter((credential) => credential.canAnchor), [credentials]);
  const [event, choose] = useOpenEvent(events);
  const [kind, setKind] = useState("attendance");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(null);
  const [fresh, setFresh] = useState(null);
  const [scanning, setScanning] = useState(false);
  const codeInput = useRef(null);
  const [anchoring, anchor] = useAnchoring();
  const forEvent = event ? issued.filter((credential) => credential.eventId === event.id) : [];
  const waiting = forEvent.filter((credential) => credential.status !== "confirmed");
  const countFor = (id) => issued.filter((credential) => credential.eventId === id).length;

  useEffect(() => {
    if (!success) return undefined;
    const id = setTimeout(() => setSuccess(null), 8000);
    return () => clearTimeout(id);
  }, [success]);

  async function sign(form) {
    if (!event) return setError("event_missing");
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const code = String(form.get("code")).replace(/[^0-9a-f]/gi, "");
      const { credential } = await api(`/api/events/${event.id}/attendance`, { body: { code, kind } });
      setFresh(credential.id);
      setSuccess(t("organizer.signedOk", { name: credential.learnerName }));
      await reload();
      if (chainEnabled) anchor(credential.id);
      return true;
    } catch (failure) { setError(failure.code ?? "unknown"); return false; }
    finally { setBusy(false); }
  }
  async function anchorAll() { for (const credential of waiting) await anchor(credential.id); }

  if (!events.length) {
    return <div className="view view--narrow">
      <PageHeader id="org-title" kicker={profile.organizerName} title={t("organizer.checkin")} />
      <Empty icon="calendar" title={t("organizer.noEventsTitle")} action={<Link className="gm-btn gm-btn--primary" to="/app/events"><Icon name="plus" />{t("organizer.goEvents")}</Link>}>{t("organizer.noEventsD")}</Empty>
    </div>;
  }

  return <div className="view">
    <PageHeader id="org-title" kicker={profile.organizerName} title={t("organizer.checkin")} lead={t("organizer.approvedNote")} />

    <div className="checkin-layout">
      <form className="checkin" aria-labelledby="org-title" onSubmit={async (submit) => {
        submit.preventDefault();
        const el = submit.currentTarget;
        if (await sign(new FormData(el))) el.reset();
      }}>
        <label className="gm-field">
          <span className="checkin__step"><span>1</span>{t("organizer.eventLabel")}</span>
          <select className="gm-select" value={event?.id ?? ""} onChange={(change) => { choose(change.target.value); setSuccess(null); setError(null); }}>
            {events.map((item) => <option key={item.id} value={item.id}>{item.title} · {date(item.eventDate)} · {t("organizer.marksCount", { n: countFor(item.id) })}</option>)}
          </select>
          <span className="checkin__meta"><FormatTag format={event?.format} /><Link className="checkin__manage" to="/app/events">{t("organizer.manage")} →</Link></span>
        </label>

        <div className="gm-field">
          <span className="checkin__step"><span>2</span>{t("organizer.who")}</span>
          {scanning ? <QrScanner onClose={() => setScanning(false)} onCode={(text) => {
            const clean = text.replace(/[^0-9a-f]/gi, "").slice(0, 16).toUpperCase();
            setScanning(false);
            if (clean.length === 16) { codeInput.current.value = groupCode(clean); setError(null); } else setError("invalid_code");
          }} /> : <button type="button" className="scan-btn" onClick={() => setScanning(true)}>
            <Icon name="scan" /><span><b>{t("scanner.open")}</b><small>{t("organizer.scanHint")}</small></span>
          </button>}
          <span className="or-rule"><span>{t("organizer.orType")}</span></span>
          <label className="gm-field">
            <span className="gm-sr">{t("organizer.code")}</span>
            <input ref={codeInput} className="gm-input gm-input--mono code-input" name="code" required autoComplete="off" autoCapitalize="characters" spellCheck="false"
              maxLength={24} placeholder="A1B2-C3D4-E5F6-7788" inputMode="text" aria-describedby="code-hint"
              onChange={(change) => { const clean = change.target.value.replace(/[^0-9a-f]/gi, "").slice(0, 16).toUpperCase(); change.target.value = groupCode(clean); }} />
            <span className="gm-field__hint" id="code-hint">{t("organizer.codeHint")}</span>
          </label>
        </div>

        <fieldset className="gm-field kind-set">
          <legend className="checkin__step"><span>3</span>{t("organizer.kind")}</legend>
          <div className="kind-grid">{KINDS.map((value) => (
            <button type="button" key={value} className="kind-btn" aria-pressed={kind === value} onClick={() => setKind(value)}><Icon name={KIND_ICON[value]} />{t(`mark.${value}`)}</button>
          ))}</div>
        </fieldset>
        <ErrorNote code={error} />
        {success ? <div className="gm-banner gm-banner--onchain checkin__ok" role="status">
          <Icon name="check" />
          <div><strong>{success}</strong><span className="gm-small">{t("organizer.signedD")}</span></div>
        </div> : null}
        <button className="gm-btn gm-btn--primary gm-btn--lg gm-btn--block" disabled={busy}><Icon name="check" />{busy ? t("auth.working") : t("organizer.issue")}</button>
      </form>

      <section className="view-section" aria-labelledby="issued-title">
        <div className="event-summary">
          <div className="event-summary__text">
            <span className="gm-label">{date(event.eventDate)}</span>
            <h2 id="issued-title" className="section-title">{event.title}</h2>
            <FormatTag format={event.format} />
          </div>
          {waiting.length && chainEnabled ? <button type="button" className="gm-btn gm-btn--secondary gm-btn--sm" onClick={anchorAll}><Icon name="knot" />{t("organizer.anchorAll")} · {waiting.length}</button> : null}
        </div>
        <StatRow label={t("organizer.forEvent")}>
          <Stat label={t("organizer.kpiIssued")} value={forEvent.length} icon="check" />
          <Stat label={t("organizer.kpiChain")} value={forEvent.length - waiting.length} icon="knot" tone="onchain" />
          <Stat label={t("organizer.kpiWaiting")} value={waiting.length} icon="clock" tone={waiting.length ? "waiting" : ""} />
        </StatRow>
        {forEvent.length ? <ul className="signed-list" aria-label={t("organizer.forEvent")}>
          {forEvent.map((mark) => {
            const flags = { pending: anchoring[mark.id] === "pending", failed: anchoring[mark.id] === "failed" || anchoring[mark.id] === "needs-wallet", needsWallet: anchoring[mark.id] === "needs-wallet" };
            return <SignedRow key={mark.id} mark={mark} network={chainNetwork} flags={flags} fresh={mark.id === fresh}
              action={mark.status !== "confirmed" && chainEnabled && !flags.pending && !flags.needsWallet ? <button type="button" className="gm-btn gm-btn--secondary gm-btn--sm" onClick={() => anchor(mark.id)}>
                <Icon name="refresh" />{flags.failed ? t("mark.retry") : t("mark.anchor")}</button> : null} />;
          })}
        </ul> : <Empty quiet icon="scan">{t("organizer.noIssued")}</Empty>}
      </section>
    </div>
  </div>;
}

/** Events: totals, the list of events, and a small form to add one. */
export function OrganizerEvents() {
  const { t, lang } = useI18n();
  const { data, reload } = useSession();
  const { events, credentials, profile } = data;
  const issued = useMemo(() => credentials.filter((credential) => credential.canAnchor), [credentials]);
  const [open, choose] = useOpenEvent(events);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [format, setFormat] = useState("in_person");
  const waiting = issued.filter((credential) => credential.status !== "confirmed").length;
  const day = (iso) => new Intl.DateTimeFormat(lang === "es" ? "es-419" : "en", { day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
  const month = (iso) => new Intl.DateTimeFormat(lang === "es" ? "es-419" : "en", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

  async function createEvent(formEl) {
    const form = new FormData(formEl);
    setBusy(true);
    setError(null);
    try {
      const { event: created } = await api("/api/events", { body: { title: String(form.get("title")).trim(), eventDate: String(form.get("date")), format: format || null } });
      await reload();
      choose(created.id);
      formEl.reset();
      navigate("/app");
    } catch (failure) { setError(failure.code ?? "unknown"); }
    setBusy(false);
  }

  return <div className="view">
    <PageHeader id="events-title" kicker={profile.organizerName} title={t("organizer.title")} lead={t("organizer.eventsLead")} />

    <StatRow label={t("organizer.title")}>
      <Stat label={t("organizer.kpiEvents")} value={events.length} icon="calendar" />
      <Stat label={t("organizer.kpiIssued")} value={issued.length} icon="check" />
      <Stat label={t("organizer.kpiChain")} value={issued.length - waiting} icon="knot" tone="onchain" />
      <Stat label={t("organizer.kpiWaiting")} value={waiting} icon="clock" tone={waiting ? "waiting" : ""} />
    </StatRow>

    <div className="split">
      <section className="view-section" aria-labelledby="events-list-title">
        <h2 id="events-list-title" className="section-title">{t("organizer.allEvents")}</h2>
        {events.length ? <ul className="event-list">
          {events.map((item) => {
            const marks = issued.filter((credential) => credential.eventId === item.id);
            const onChain = marks.filter((credential) => credential.status === "confirmed").length;
            const isOpen = item.id === open?.id;
            return <li key={item.id} className={`event-row${isOpen ? " is-on" : ""}`}>
              <span className="date-block" aria-hidden="true"><b>{day(item.eventDate)}</b><span>{month(item.eventDate)}</span></span>
              <div className="event-row__text">
                <b className="event-row__title">{item.title}</b>
                <span className="event-row__meta">
                  <FormatTag format={item.format} />
                  <span>{t("organizer.marksCount", { n: marks.length })}</span>
                  {marks.length ? <span className="event-row__chain"><Icon name="knot" />{onChain}/{marks.length}</span> : null}
                  {isOpen ? <span className="open-flag"><span className="live-dot" />{t("organizer.current")}</span> : null}
                </span>
              </div>
              <button type="button" className={`gm-btn gm-btn--sm ${isOpen ? "gm-btn--primary" : "gm-btn--secondary"}`} onClick={() => { choose(item.id); navigate("/app"); }}>
                <Icon name="scan" />{isOpen ? t("organizer.goCheckin") : t("organizer.open")}</button>
            </li>;
          })}
        </ul> : <Empty quiet icon="calendar">{t("organizer.none")}</Empty>}
      </section>

      <section className="gm-card composer" aria-labelledby="new-event-title">
        <div className="settings-head">
          <span className="setup-card__icon"><Icon name="plus" /></span>
          <h2 id="new-event-title" className="card-title">{t("organizer.newEvent")}</h2>
        </div>
        <form className="card-stack" onSubmit={(submit) => { submit.preventDefault(); createEvent(submit.currentTarget); }}>
          <label className="gm-field"><span className="gm-field__label">{t("organizer.eventTitle")}</span>
            <input className="gm-input" name="title" required maxLength={120} /></label>
          <label className="gm-field"><span className="gm-field__label">{t("organizer.eventDate")}</span>
            <input className="gm-input" name="date" type="date" required defaultValue={today()} /></label>
          <div className="gm-field">
            <span className="gm-field__label" id="format-label">{t("organizer.formatLabel")}</span>
            <Segmented label={t("organizer.formatLabel")} value={format} onChange={setFormat}
              options={[["in_person", t("organizer.format.in_person"), "pin"], ["online", t("organizer.format.online"), "globe"], ["", t("organizer.format.none")]]} />
            <span className="gm-field__hint">{t("organizer.formatHint")}</span>
          </div>
          <ErrorNote code={error} />
          <button className="gm-btn gm-btn--primary" disabled={busy}><Icon name="plus" />{busy ? t("auth.working") : t("organizer.create")}</button>
        </form>
      </section>
    </div>
  </div>;
}
