import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./ui.jsx";
import { Link } from "./lib/router.jsx";
import { useI18n } from "./lib/i18n.jsx";

/* ==========================================================================
   Flow kit: the patterns that keep each screen to one job.
   Sheet (dialog / drawer / bottom sheet), Confirm, Disclosure, Help, Stepper,
   ListRow, SectionCard, BackLink, Toasts. All keyboard-first.
   ========================================================================== */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
const stack = []; // open sheets, topmost last: only the topmost handles keys

/**
 * A modal surface. kind="dialog" is centered; kind="drawer" slides in from the right.
 * Both become a bottom sheet on phones. Focus is trapped inside, Escape closes,
 * the page behind is inert and does not scroll, and focus returns to the opener.
 */
export function Sheet({ open, onClose, title, kicker, kind = "drawer", size = "", children, footer, describedBy }) {
  const { t } = useI18n();
  const panel = useRef(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const token = {};
    stack.push(token);
    const root = document.getElementById("root");
    const { body } = document;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    if (stack.length === 1) {
      root?.setAttribute("inert", "");
      body.style.overflow = "hidden";
      if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    }
    const focusFirst = () => {
      const el = panel.current;
      if (!el) return;
      const target = el.querySelector("[data-autofocus]") ?? el;
      target.focus({ preventScroll: true });
    };
    const frame = requestAnimationFrame(focusFirst);
    const onKey = (event) => {
      if (stack[stack.length - 1] !== token) return;
      if (event.key === "Escape") { event.stopPropagation(); closeRef.current?.(); return; }
      if (event.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey, true);
      stack.splice(stack.indexOf(token), 1);
      if (!stack.length) {
        root?.removeAttribute("inert");
        body.style.overflow = "";
        body.style.paddingRight = "";
      }
      if (opener && typeof opener.focus === "function" && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  return createPortal(<div className={`sheet sheet--${kind}${size ? ` sheet--${size}` : ""}`}>
    <div className="sheet__scrim" onClick={() => onClose?.()} aria-hidden="true" />
    <div className="sheet__panel" ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={describedBy} tabIndex={-1}>
      <span className="sheet__grip" aria-hidden="true" />
      <header className="sheet__head">
        <div className="sheet__titles">
          {kicker ? <span className="sheet__kicker">{kicker}</span> : null}
          <h2 id={titleId} className="sheet__title">{title}</h2>
        </div>
        <button type="button" className="icon-btn sheet__close" onClick={() => onClose?.()} aria-label={t("common.close")}><Icon name="x" /></button>
      </header>
      <div className="sheet__body">{children}</div>
      {footer ? <footer className="sheet__foot">{footer}</footer> : null}
    </div>
  </div>, document.body);
}

/**
 * Ask before something that can't be undone. Returns [element, ask].
 * ask({ title, body, confirm, danger }) resolves to true or false.
 */
export function useConfirm() {
  const { t } = useI18n();
  const [ask, setAsk] = useState(null);
  const resolver = useRef(null);
  const confirm = useCallback((options) => new Promise((resolve) => { resolver.current = resolve; setAsk(options); }), []);
  const done = (value) => { resolver.current?.(value); resolver.current = null; setAsk(null); };
  const element = <Sheet open={Boolean(ask)} kind="dialog" size="sm" title={ask?.title ?? ""} onClose={() => done(false)}
    footer={<>
      <button type="button" className="gm-btn gm-btn--soft" data-autofocus={ask?.danger ? true : undefined} onClick={() => done(false)}>{ask?.cancel ?? t("common.cancel")}</button>
      <button type="button" className={`gm-btn ${ask?.danger ? "gm-btn--danger" : "gm-btn--primary"}`} data-autofocus={ask?.danger ? undefined : true} onClick={() => done(true)}>{ask?.confirm ?? t("common.continue")}</button>
    </>}>
    {ask?.body ? <p className="sheet__text">{ask.body}</p> : null}
  </Sheet>;
  return [element, confirm];
}

/** A button that shows or hides the content under it. */
export function Disclosure({ label, children, defaultOpen = false, className = "" }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return <div className={`disclosure${open ? " is-open" : ""}${className ? ` ${className}` : ""}`}>
    <button type="button" className="disclosure__toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <Icon name="chevron" className="icon disclosure__chev" /><span>{label}</span>
    </button>
    <div id={id} className="disclosure__body" hidden={!open}>{children}</div>
  </div>;
}

/** "What's this?": a plain-language explanation of a technical word, opened on demand. */
export function Help({ term, label, compact = false }) {
  const { t, raw } = useI18n();
  const [open, setOpen] = useState(false);
  const id = useId();
  const entry = raw(`glossary.terms.${term}`);
  if (!entry) return null;
  return <span className="help">
    <button type="button" className={compact ? "help__btn help__btn--compact" : "help__btn"} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
      aria-label={compact ? `${t("common.whatsThis")} ${entry[0]}` : undefined}>
      <span aria-hidden="true">?</span>{compact ? null : label ?? t("common.whatsThis")}
    </button>
    {open ? <span id={id} className="help__tip" role="note"><b>{entry[0]}</b> {entry[1]}</span> : null}
  </span>;
}

/** Steps as knots on a strand. The current step glows; done steps are filled ink. */
export function Stepper({ steps, current, label }) {
  const { t } = useI18n();
  return <ol className="stepper" aria-label={label}>
    {steps.map((text, index) => {
      const state = index < current ? "done" : index === current ? "current" : "todo";
      return <li key={index} className={`stepper__step is-${state}`} aria-current={state === "current" ? "step" : undefined}>
        <span className="stepper__knot" aria-hidden="true">{state === "done" ? <Icon name="check" className="" /> : index + 1}</span>
        <span className="stepper__label">{text}<span className="gm-sr"> · {t(`home.state.${state}`)}</span></span>
      </li>;
    })}
  </ol>;
}

/** One row in a list that leads somewhere: icon, title, one line of meta, a trailing hint. */
export function ListRow({ to, onClick, icon, lead, title, meta, trailing, tone = "", chevron = true, current = false }) {
  const body = <>
    {lead ?? (icon ? <span className="list-row__icon"><Icon name={icon} /></span> : null)}
    <span className="list-row__text"><span className="list-row__title">{title}</span>{meta ? <span className="list-row__meta">{meta}</span> : null}</span>
    {trailing ? <span className="list-row__trail">{trailing}</span> : null}
    {chevron ? <Icon name="chevron" className="icon list-row__chev" /> : null}
  </>;
  const cls = `list-row${tone ? ` list-row--${tone}` : ""}${current ? " is-current" : ""}`;
  if (to) return <Link className={cls} to={to}>{body}</Link>;
  if (onClick) return <button type="button" className={cls} onClick={onClick}>{body}</button>;
  return <div className={cls}>{body}</div>;
}

export function ListGroup({ children, label }) {
  return <ul className="list-group" aria-label={label}>{React.Children.toArray(children).filter(Boolean).map((child, index) => <li key={index}>{child}</li>)}</ul>;
}

/** A quiet card with an optional title row. One per job; never nested. */
export function SectionCard({ title, lead, id, actions, children, tone = "", as: Tag = "section" }) {
  const headingId = useId();
  return <Tag className={`section-card${tone ? ` section-card--${tone}` : ""}`} aria-labelledby={title ? (id ?? headingId) : undefined}>
    {title ? <div className="section-card__head">
      <div className="section-card__titles">
        <h2 id={id ?? headingId} className="section-card__title">{title}</h2>
        {lead ? <p className="section-card__lead">{lead}</p> : null}
      </div>
      {actions ? <div className="section-card__actions">{actions}</div> : null}
    </div> : null}
    {children}
  </Tag>;
}

export function BackLink({ to, children }) {
  return <Link className="back-link" to={to}><Icon name="chevron" className="icon back-link__chev" />{children}</Link>;
}

/** Inline numbers as one sentence-like line: "7 marks · 1 win · 6 on Stellar". */
export function Facts({ items, label }) {
  return <p className="facts-line" aria-label={label}>
    {items.filter(Boolean).map(([value, text], index) => <span key={index} className="facts-line__item"><b>{value}</b> {text}</span>)}
  </p>;
}

/* ---------- Toasts: short confirmations that don't move the layout ---------- */

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((title, detail, tone = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((list) => [...list.slice(-2), { id, title, detail, tone }]);
    setTimeout(() => setToasts((list) => list.filter((item) => item.id !== id)), 5200);
  }, []);
  const { t } = useI18n();
  return <ToastContext.Provider value={push}>
    {children}
    {createPortal(<div className="toasts" role="status" aria-live="polite">
      {toasts.map((toast) => <div key={toast.id} className={`gm-toast gm-toast--${toast.tone}`}>
        <i className="gm-toast__dot" aria-hidden="true">{toast.tone === "ok" ? <Icon name="check" className="" /> : null}</i>
        <div><strong>{toast.title}</strong>{toast.detail ? <span>{toast.detail}</span> : null}</div>
        <button type="button" onClick={() => setToasts((list) => list.filter((item) => item.id !== toast.id))} aria-label={t("common.close")}><Icon name="x" /></button>
      </div>)}
    </div>, document.body)}
  </ToastContext.Provider>;
}

export const useToast = () => useContext(ToastContext);

/** Remembers a small per-viewer preference. Storage can fail; the default always works. */
export function useStored(key, fallback) {
  const [value, setValue] = useState(() => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } });
  const set = useCallback((next) => { try { localStorage.setItem(key, next); } catch { /* fine */ } setValue(next); }, [key]);
  return useMemo(() => [value, set], [value, set]);
}
