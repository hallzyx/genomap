import React, { useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Empty, ErrorNote, Icon, KIND_ICON, PageHeader, Segmented, groupCode } from "../ui.jsx";
import { BackLink, Facts, ListGroup, ListRow, Sheet, useToast } from "../kit.jsx";
import { QrScanner } from "../lib/scanner.jsx";
import { StateGlyph, markState } from "../marks.jsx";
import { Link, navigate } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

const KINDS = ["attendance", "winner", "staff", "speaker"];
const today = () => new Date().toISOString().slice(0, 10);
const EVENT_KEY = "gm-event";
const RECENT = 5;
const RECENT_PHONE = 3; // phones show fewer rows; the rest is one tap away on the event page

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

/** Opens or closes an event's check-in on the server. */
function useCheckinToggle() {
  const { reload } = useSession();
  const [error, setError] = useState(null);
  async function setOpen(event, open) {
    setError(null);
    try { await api(`/api/events/${event.id}/checkin`, { body: { open } }); await reload(); } catch (failure) { setError(failure.code ?? "unknown"); }
  }
  return [setOpen, error];
}

/** Anchoring state per mark, shared by the check-in list and the event page. */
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
  const flagsOf = (id) => ({ pending: anchoring[id] === "pending", failed: anchoring[id] === "failed" || anchoring[id] === "needs-wallet", needsWallet: anchoring[id] === "needs-wallet" });
  return [flagsOf, anchor];
}

/** One signed mark: who, what, where it stands on Stellar, and the one action it may need. */
function SignedRow({ mark, flags, onAnchor, chainEnabled, fresh }) {
  const { t, ago } = useI18n();
  const state = markState(mark, flags);
  const canAnchor = mark.status !== "confirmed" && chainEnabled && !flags.pending && !flags.needsWallet;
  return <li className={`signed-row${fresh ? " is-new" : ""}`}>
    <Avatar name={mark.learnerName} size="sm" />
    <div className="signed-row__who">
      <b>{mark.learnerName}</b>
      <span className="gm-small">{t(`mark.${mark.kind}`)} · {ago(mark.issuedAt)}</span>
      {state === "failed" ? <span className="signed-row__note" role="alert">{flags.needsWallet ? t("mark.needsWallet") : t("mark.failedD")}</span> : null}
    </div>
    <div className="signed-row__state">
      <StateGlyph state={state} />
      {canAnchor ? <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={() => onAnchor(mark.id)}>
        {flags.failed ? t("mark.retry") : t("mark.anchorShort")}</button> : null}
    </div>
  </li>;
}

/** "12 signed · 3 waiting for Stellar  [Anchor all]" */
function EventTally({ marks, chainEnabled, onAnchorAll }) {
  const { t } = useI18n();
  const waiting = marks.filter((mark) => mark.status !== "confirmed").length;
  return <div className="tally">
    <Facts items={[[marks.length, t("organizer.signedN", { n: marks.length })], [marks.length - waiting, t("passport.onchainN", { n: marks.length - waiting })], waiting ? [waiting, t("organizer.waitingN", { n: waiting })] : null]} />
    {waiting && chainEnabled ? <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={onAnchorAll}><Icon name="stellar" />{t("organizer.anchorAll")}</button> : null}
  </div>;
}

function EventPicker({ open, onClose, events, current, onPick, countFor }) {
  const { t, date } = useI18n();
  return <Sheet open={open} onClose={onClose} title={t("organizer.pick")} kind="drawer">
    <div className="sheet-stack">
      <ListGroup label={t("organizer.pick")}>
        {events.map((item) => <ListRow key={item.id} current={item.id === current?.id} onClick={() => { onPick(item.id); onClose(); }}
          lead={<DateBlock iso={item.eventDate} />} title={item.title}
          meta={[date(item.eventDate), item.format ? t(`organizer.format.${item.format}`) : null, item.checkinOpen ? null : t("organizer.checkinClosed"), t("organizer.marksCount", { n: countFor(item.id) })].filter(Boolean).join(" · ")}
          trailing={item.id === current?.id ? <span className="open-flag"><span className="live-dot" />{t("organizer.current")}</span> : null} chevron={false} />)}
      </ListGroup>
      <Link className="gm-btn gm-btn--soft" to="/app/events?new=1" onClick={onClose}><Icon name="plus" />{t("organizer.newEvent")}</Link>
    </div>
  </Sheet>;
}

/** The ticket's fingerprint: concentric ridges that draw themselves in once the mark is signed. */
function Fingerprint({ done }) {
  const rings = [[12, 16, 40], [22, 29, 70], [32, 42, 90], [42, 55, 120], [52, 67, 150]];
  return <div className={`tk__fp${done ? " is-done" : ""}`} aria-hidden="true">
    <svg viewBox="0 0 130 150"><g transform="translate(65 80)">
      {rings.map(([rx, ry, dash], index) => <ellipse key={rx} className="tk__ring" rx={rx} ry={ry} style={{ "--d": dash, animationDelay: `${index * 0.1}s` }} />)}
    </g></svg>
    <span className="tk__beam" />
  </div>;
}

const cleanUsername = (value) => value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24);

/** Check-in: a focused mode for the door. The event is chosen once; then scan or type, pick, sign. */
export function OrganizerCheckin() {
  const { t, date } = useI18n();
  const { data, reload } = useSession();
  const { events, credentials, chainEnabled } = data;
  const issued = useMemo(() => credentials.filter((credential) => credential.canAnchor), [credentials]);
  const [event, choose] = useOpenEvent(events);
  const [kind, setKind] = useState("attendance");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(null);
  const [fresh, setFresh] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [picking, setPicking] = useState(false);
  const codeInput = useRef(null);
  const [username, setUsername] = useState("");
  const [scanned, setScanned] = useState(null); // a bare check-in code, for people without a username yet
  const [signedAs, setSignedAs] = useState(null);
  const [flagsOf, anchor] = useAnchoring();
  const [setOpen, toggleError] = useCheckinToggle();
  const forEvent = event ? issued.filter((credential) => credential.eventId === event.id) : [];
  const recent = [...forEvent].sort((a, b) => (a.issuedAt < b.issuedAt ? 1 : -1)).slice(0, RECENT);
  const waiting = forEvent.filter((credential) => credential.status !== "confirmed");
  const countFor = (id) => issued.filter((credential) => credential.eventId === id).length;

  useEffect(() => {
    if (!success) return undefined;
    const id = setTimeout(() => setSuccess(null), 8000);
    return () => clearTimeout(id);
  }, [success]);

  useEffect(() => {
    const onKey = (key) => { if (key.altKey && key.key.toLowerCase() === "q") { key.preventDefault(); setScanning((on) => !on); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** A QR carries "@username" (or a bare 16-character code for people who have not picked one). */
  function readQr(text) {
    const value = text.trim();
    setScanning(false);
    setError(null);
    const handle = value.replace(/^@/, "").toLowerCase();
    const code = value.replace(/[^0-9a-f]/gi, "").toUpperCase();
    if (value.startsWith("@") && /^[a-z0-9_]{3,24}$/.test(handle)) { setScanned(null); setUsername(handle); }
    else if (/^[0-9a-f-\s]{16,19}$/i.test(value) && code.length === 16) { setScanned(code); setUsername(""); }
    else setError("invalid_username");
  }

  async function sign() {
    if (!event) return setError("event_missing");
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const who = scanned ? { code: scanned } : { username };
      const { credential } = await api(`/api/events/${event.id}/attendance`, { body: { ...who, kind } });
      setSignedAs(scanned ? credential.learnerName : `@${username}`);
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
      <PageHeader id="org-title" title={t("organizer.checkin")} />
      <Empty icon="calendar" title={t("organizer.noEventsTitle")} action={<Link className="gm-btn gm-btn--primary" to="/app/events?new=1"><Icon name="plus" />{t("organizer.goEvents")}</Link>}>{t("organizer.noEventsD")}</Empty>
    </div>;
  }

  return <div className="view checkin-view">
    <PageHeader id="org-title" kicker={t("organizer.checkin")} title={event.title}
      lead={<span className="head-meta">{date(event.eventDate)}<FormatTag format={event.format} />
        <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={() => setPicking(true)}><Icon name="calendar" />{t("organizer.change")}</button></span>} />

    <div className="checkin-layout checkin-layout--ticket">
      <form className={`tk tk--${kind}`} data-theme="light" aria-label={t("organizer.formLabel")} onSubmit={async (submit) => {
        submit.preventDefault();
        if (await sign()) { setUsername(""); setScanned(null); codeInput.current?.focus(); }
      }}>
        <aside className="tk__stub">
          <small className="tk__kicker">{t("organizer.passLabel")}<br />{date(event.eventDate)}</small>
          <Fingerprint done={Boolean(success)} />
          <div className="tk__who">
            {success ? <small>{t("organizer.signedFor")}</small> : null}
            <b>{success ? signedAs : scanned ? groupCode(scanned) : username ? `@${username}` : "@usuario"}</b>
          </div>
          <span className={`tk__state${success ? " is-ok" : ""}`}>{busy ? t("auth.working") : success ? `✓ ${t("organizer.stSigned")}` : t("organizer.stWaiting")}</span>
        </aside>
        <div className="tk__main">
          <header className="tk__bar"><Icon name="stellar" /><b>GENOMAP</b><span>{event.title}</span></header>
          <div className="tk__body">
            <section className="tk__step">
              <h3 className="tk__label"><i>1</i>{t("organizer.step1")}</h3>
              {scanning ? <QrScanner onClose={() => setScanning(false)} onCode={readQr} /> : <button type="button" className="tk__scan" onClick={() => setScanning(true)}>
                <Icon name="scan" /><span><b>{t("scanner.open")}</b><small>{t("organizer.scanHint")}</small></span><kbd>ALT+Q</kbd>
              </button>}
              <label className="tk__field">
                <span className="tk__label tk__label--soft">{t("organizer.orType")}</span>
                {scanned ? <span className="tk__user tk__user--code"><b>{groupCode(scanned)}</b><small>{t("organizer.codeRead")}</small>
                  <button type="button" className="gm-link gm-small" onClick={() => setScanned(null)}>{t("organizer.clearScan")}</button></span>
                  : <span className="tk__user"><i>@</i>
                    <input ref={codeInput} name="username" value={username} onChange={(change) => setUsername(cleanUsername(change.target.value))}
                      required minLength={3} maxLength={24} autoComplete="off" autoCapitalize="none" spellCheck="false" placeholder="arrozdev" aria-describedby="user-hint" />
                    <small>{username.length}/24</small></span>}
                <span className="tk__hint" id="user-hint">{t("organizer.userHint")}</span>
              </label>
            </section>
            <fieldset className="tk__step tk__roles">
              <legend className="tk__label"><i>2</i>{t("organizer.step2")}</legend>
              <div className="tk__tiles">{KINDS.map((value) => (
                <button type="button" key={value} className={`tk__tile tk__tile--${value}`} aria-pressed={kind === value} onClick={() => setKind(value)}>
                  <span className="tk__ico"><Icon name={KIND_ICON[value]} /></span>{t(`mark.${value}`)}</button>
              ))}</div>
            </fieldset>
            {!event.checkinOpen ? <p className="checkin__closed" role="status"><Icon name="bang" />{t("organizer.checkinClosed")}
              <button type="button" className="gm-link" onClick={() => setOpen(event, true)}>{t("organizer.reopenCheckin")}</button></p> : null}
            <ErrorNote code={error ?? toggleError} />
            {success ? <p className="checkin__ok" role="status"><Icon name="check" />{success}</p> : null}
            <button className="tk__go" disabled={busy || !event.checkinOpen || (!scanned && username.length < 3)}><Icon name="check" />{busy ? t("auth.working") : t("organizer.issue")}</button>
          </div>
        </div>
      </form>

      <section className="block" aria-labelledby="recent-title">
        <div className="block__head">
          <h2 id="recent-title" className="block__title">{t("organizer.justSigned")}</h2>
          {forEvent.length > RECENT_PHONE ? <Link className={`gm-link gm-small${forEvent.length > RECENT ? "" : " only-phone"}`} to={`/app/events/${event.id}`}>{t("organizer.seeAll", { n: forEvent.length })}</Link> : null}
        </div>
        {forEvent.length ? <>
          <EventTally marks={forEvent} chainEnabled={chainEnabled} onAnchorAll={anchorAll} />
          <ul className="signed-list" aria-labelledby="recent-title">
            {recent.map((mark) => <SignedRow key={mark.id} mark={mark} flags={flagsOf(mark.id)} chainEnabled={chainEnabled} onAnchor={anchor} fresh={mark.id === fresh} />)}
          </ul>
        </> : <Empty quiet icon="scan">{t("organizer.noIssued")}</Empty>}
      </section>
    </div>
    <EventPicker open={picking} onClose={() => setPicking(false)} events={events} current={event} countFor={countFor} onPick={(id) => { choose(id); setSuccess(null); setError(null); }} />
  </div>;
}

function DateBlock({ iso }) {
  const { lang } = useI18n();
  const locale = lang === "es" ? "es-419" : "en";
  const at = new Date(`${iso}T00:00:00Z`);
  return <span className="date-block" aria-hidden="true">
    <b>{new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: "UTC" }).format(at)}</b>
    <span>{new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(at)}</span>
  </span>;
}

function NewEventSheet({ open, onClose, onCreated }) {
  const { t } = useI18n();
  const { reload } = useSession();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [format, setFormat] = useState("in_person");
  async function create(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { event: created } = await api("/api/events", { body: { title: String(form.get("title")).trim(), eventDate: String(form.get("date")), format: format || null } });
      await reload();
      onCreated(created);
    } catch (failure) { setError(failure.code ?? "unknown"); }
    setBusy(false);
  }
  return <Sheet open={open} onClose={onClose} kind="dialog" title={t("organizer.newEvent")}>
    <form className="form" onSubmit={create} id="new-event">
      <label className="gm-field"><span className="gm-field__label">{t("organizer.eventTitle")}</span>
        <input className="gm-input" name="title" required maxLength={120} data-autofocus /></label>
      <label className="gm-field"><span className="gm-field__label">{t("organizer.eventDate")}</span>
        <input className="gm-input" name="date" type="date" required defaultValue={today()} /></label>
      <div className="gm-field">
        <span className="gm-field__label">{t("organizer.formatLabel")}</span>
        <Segmented label={t("organizer.formatLabel")} value={format} onChange={setFormat}
          options={[["in_person", t("organizer.format.in_person"), "pin"], ["online", t("organizer.format.online"), "globe"], ["", t("organizer.format.none")]]} />
        <span className="gm-field__hint">{t("organizer.formatHint")}</span>
      </div>
      <ErrorNote code={error} />
      <div className="form__actions">
        <button className="gm-btn gm-btn--primary" disabled={busy}>{busy ? t("auth.working") : t("organizer.create")}</button>
        <button type="button" className="gm-btn gm-btn--soft" onClick={onClose}>{t("common.cancel")}</button>
      </div>
    </form>
  </Sheet>;
}

/** Events: one list. New events open in a dialog; each event has its own page. */
export function OrganizerEvents() {
  const { t, date } = useI18n();
  const toast = useToast();
  const { data } = useSession();
  const { events, credentials } = data;
  const issued = useMemo(() => credentials.filter((credential) => credential.canAnchor), [credentials]);
  const [open, choose] = useOpenEvent(events);
  const [creating, setCreating] = useState(() => new URLSearchParams(location.search).has("new"));
  const close = () => { setCreating(false); if (location.search) history.replaceState(null, "", "/app/events"); };

  return <div className="view view--narrow">
    <PageHeader id="events-title" title={t("organizer.title")} lead={t("organizer.eventsLead")}
      actions={<button type="button" className="gm-btn gm-btn--primary gm-btn--sm" onClick={() => setCreating(true)}><Icon name="plus" />{t("organizer.newEvent")}</button>} />
    {events.length ? <ListGroup label={t("organizer.allEvents")}>
      {events.map((item) => {
        const marks = issued.filter((credential) => credential.eventId === item.id);
        const isOpen = item.id === open?.id;
        return <ListRow key={item.id} to={`/app/events/${item.id}`} lead={<DateBlock iso={item.eventDate} />} title={item.title}
          meta={[date(item.eventDate), item.format ? t(`organizer.format.${item.format}`) : null, item.checkinOpen ? null : t("organizer.checkinClosed"), t("organizer.marksCount", { n: marks.length })].filter(Boolean).join(" · ")}
          trailing={isOpen ? <span className="open-flag"><span className="live-dot" />{t("organizer.current")}</span> : null} />;
      })}
    </ListGroup> : <Empty icon="calendar" title={t("organizer.noEventsTitle")}>{t("organizer.none")}</Empty>}
    <NewEventSheet open={creating} onClose={close} onCreated={(created) => {
      choose(created.id);
      close();
      toast(t("organizer.created"), created.title);
      navigate("/app");
    }} />
  </div>;
}

/** One event: its numbers, every mark signed there, and the way back to the door. */
export function EventDetail({ id }) {
  const { t, date } = useI18n();
  const { data } = useSession();
  const { events, credentials, chainEnabled } = data;
  const event = events.find((item) => item.id === id);
  const [, choose] = useOpenEvent(events);
  const [flagsOf, anchor] = useAnchoring();
  const [setOpen, toggleError] = useCheckinToggle();
  if (!event) return <div className="view view--narrow"><BackLink to="/app/events">{t("organizer.title")}</BackLink><Empty title={t("errors.event_missing")} /></div>;
  const marks = credentials.filter((credential) => credential.canAnchor && credential.eventId === id).sort((a, b) => (a.issuedAt < b.issuedAt ? 1 : -1));
  const waiting = marks.filter((mark) => mark.status !== "confirmed");
  return <div className="view view--narrow">
    <BackLink to="/app/events">{t("organizer.title")}</BackLink>
    <PageHeader id="event-title" title={event.title} lead={<span className="head-meta">{date(event.eventDate)}<FormatTag format={event.format} /></span>}
      actions={<button type="button" className="gm-btn gm-btn--primary gm-btn--sm" onClick={() => { choose(event.id); navigate("/app"); }}><Icon name="scan" />{t("organizer.open")}</button>} />
    <div className="checkin-state">
      <span className={`format-tag${event.checkinOpen ? "" : " is-closed"}`}>{event.checkinOpen ? t("organizer.checkinOpen") : t("organizer.checkinClosed")}</span>
      <button type="button" className="gm-btn gm-btn--soft gm-btn--sm" onClick={() => setOpen(event, !event.checkinOpen)}>{event.checkinOpen ? t("organizer.closeCheckin") : t("organizer.reopenCheckin")}</button>
    </div>
    <ErrorNote code={toggleError} />
    {marks.length ? <section className="block" aria-labelledby="event-marks">
      <div className="block__head"><h2 id="event-marks" className="block__title">{t("organizer.forEvent")}</h2></div>
      <EventTally marks={marks} chainEnabled={chainEnabled} onAnchorAll={async () => { for (const mark of waiting) await anchor(mark.id); }} />
      <ul className="signed-list" aria-labelledby="event-marks">
        {marks.map((mark) => <SignedRow key={mark.id} mark={mark} flags={flagsOf(mark.id)} chainEnabled={chainEnabled} onAnchor={anchor} />)}
      </ul>
    </section> : <Empty quiet icon="scan">{t("organizer.noIssued")}</Empty>}
  </div>;
}
