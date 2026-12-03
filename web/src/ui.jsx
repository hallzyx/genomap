import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "./lib/i18n.jsx";

/** Icon sprite, rendered once. Icons are referenced with <Icon name="..." />. */
export function Sprite() {
  return <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
    <symbol id="i-check" viewBox="0 0 12 12"><path d="M2.5 6.4 5 8.8l4.6-5.3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></symbol>
    <symbol id="i-knot" viewBox="0 0 12 12"><path d="M3 1.5c0 3 6 3 6 4.5S3 7.5 3 10.5M9 1.5c0 1.2-.9 2-2 2.6M5 7.9c-1.1.6-2 1.4-2 2.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></symbol>
    <symbol id="i-bang" viewBox="0 0 12 12"><path d="M6 2.2v4.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><circle cx="6" cy="9.6" r="1.3" fill="currentColor" /></symbol>
    <symbol id="i-arrow" viewBox="0 0 16 16"><path d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></symbol>
    <symbol id="i-lock" viewBox="0 0 20 20"><rect x="3.5" y="8.5" width="13" height="9" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M6.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /></symbol>
    <symbol id="i-search" viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m13 13 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></symbol>
    <symbol id="i-scan" viewBox="0 0 20 20"><path d="M3.5 7V5A1.5 1.5 0 0 1 5 3.5h2M13 3.5h2A1.5 1.5 0 0 1 16.5 5v2M16.5 13v2a1.5 1.5 0 0 1-1.5 1.5h-2M7 16.5H5A1.5 1.5 0 0 1 3.5 15v-2M3.5 10h13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></symbol>
    <symbol id="i-copy" viewBox="0 0 20 20"><rect x="6.5" y="6.5" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M13.5 6.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v7A1.5 1.5 0 0 0 5 13.5h1.5" fill="none" stroke="currentColor" strokeWidth="1.8" /></symbol>
    <symbol id="i-refresh" viewBox="0 0 20 20"><path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3.7h-3.7" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></symbol>
    <symbol id="i-share" viewBox="0 0 20 20"><path d="M10 13V3.5M6 7l4-4 4 4M4 11v4.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></symbol>
    <symbol id="i-sun" viewBox="0 0 20 20"><circle cx="10" cy="10" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></symbol>
    <symbol id="i-menu" viewBox="0 0 20 20"><path d="M3.5 6h13M3.5 10h13M3.5 14h13" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></symbol>
    <symbol id="i-moon" viewBox="0 0 20 20"><path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></symbol>
    {/* App icons: 20px grid, 1.8 stroke, round caps. Same family as the trust glyphs above. */}
      <symbol id="i-home" viewBox="0 0 20 20"><path d="M3.5 9 10 3.5 16.5 9v7a1 1 0 0 1-1 1h-3.5v-5h-4v5H4.5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></symbol>
      <symbol id="i-trail" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 3c0 4 8 3.5 8 7s-8 3-8 7" /><path d="M14 3c0 1.6-1.2 2.6-2.6 3.3M8.6 13.7C7.2 14.4 6 15.4 6 17" /></g></symbol>
      <symbol id="i-gift" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7.5" width="14" height="4" rx="1" /><path d="M4.5 11.5V16a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-4.5M10 7.5V17M10 7.5S8.8 3.5 6.5 3.5a1.8 1.8 0 0 0 0 3.6c1.6.4 3.5.4 3.5.4zM10 7.5s1.2-4 3.5-4a1.8 1.8 0 0 1 0 3.6c-1.6.4-3.5.4-3.5.4z" /></g></symbol>
      <symbol id="i-qr" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="3" width="5.5" height="5.5" rx="1" /><rect x="11.5" y="3" width="5.5" height="5.5" rx="1" /><rect x="3" y="11.5" width="5.5" height="5.5" rx="1" /></g><path d="M11.5 11.5h2.5v2.5h-2.5zM14.5 14.5H17V17h-2.5z" fill="currentColor" /></symbol>
      <symbol id="i-user" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10" cy="7" r="3.5" /><path d="M3.5 17c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" /></g></symbol>
      <symbol id="i-calendar" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="4.5" width="14" height="12.5" rx="2" /><path d="M3 8.5h14M7 2.5v4M13 2.5v4" /></g></symbol>
      <symbol id="i-shield" viewBox="0 0 20 20"><path d="M10 2.5 16 5v4.5c0 3.8-2.6 6.6-6 8-3.4-1.4-6-4.2-6-8V5zM7.2 9.8l2 2 3.8-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></symbol>
      <symbol id="i-pin" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M10 17.5s-5.5-5-5.5-9.3a5.5 5.5 0 0 1 11 0c0 4.3-5.5 9.3-5.5 9.3z" /><circle cx="10" cy="8.2" r="2" /></g></symbol>
      <symbol id="i-trophy" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5h8v4a4 4 0 0 1-8 0zM6 5H3.5a2.5 2.5 0 0 0 2.7 3.4M14 5h2.5a2.5 2.5 0 0 1-2.7 3.4M10 11.5v2.5M6.5 17h7M7.5 17c0-1.6 1.1-3 2.5-3s2.5 1.4 2.5 3" /></g></symbol>
      <symbol id="i-badge" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="5" width="13" height="11.5" rx="2" /><path d="M8 5V3h4v2M7 12.5c.4-1.3 1.6-2 3-2s2.6.7 3 2" /><circle cx="10" cy="8.4" r="1.4" /></g></symbol>
      <symbol id="i-mic" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="7.5" y="2.5" width="5" height="9" rx="2.5" /><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" /></g></symbol>
      <symbol id="i-external" viewBox="0 0 20 20"><path d="M11 4h5v5M16 4l-7 7M14 11.5V15a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 4 15V7.5A1.5 1.5 0 0 1 5.5 6H9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></symbol>
      <symbol id="i-link" viewBox="0 0 20 20"><path d="M8.5 11.5a3.2 3.2 0 0 0 4.6 0l2.6-2.6a3.2 3.2 0 0 0-4.6-4.6l-.9.9M11.5 8.5a3.2 3.2 0 0 0-4.6 0l-2.6 2.6a3.2 3.2 0 0 0 4.6 4.6l.9-.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></symbol>
      <symbol id="i-logout" viewBox="0 0 20 20"><path d="M8 3.5H5A1.5 1.5 0 0 0 3.5 5v10A1.5 1.5 0 0 0 5 16.5h3M13 6.5l3.5 3.5-3.5 3.5M16.5 10H8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></symbol>
      <symbol id="i-plus" viewBox="0 0 20 20"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></symbol>
      <symbol id="i-x" viewBox="0 0 20 20"><path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></symbol>
      <symbol id="i-chevron" viewBox="0 0 20 20"><path d="m7.5 4.5 5.5 5.5-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></symbol>
      <symbol id="i-globe" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="7" /><path d="M3 10h14M10 3c2 2 2.8 4.4 2.8 7S12 15 10 17c-2-2-2.8-4.4-2.8-7S8 5 10 3z" /></g></symbol>
      <symbol id="i-grid" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="6" height="6" rx="1.5" /><rect x="11" y="3" width="6" height="6" rx="1.5" /><rect x="3" y="11" width="6" height="6" rx="1.5" /><rect x="11" y="11" width="6" height="6" rx="1.5" /></g></symbol>
      <symbol id="i-list" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="5" cy="5.5" r="1.5" /><circle cx="5" cy="14.5" r="1.5" /><path d="M5 7v6M9 5.5h8M9 14.5h8" /></g></symbol>
      <symbol id="i-clock" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10" cy="10" r="7" /><path d="M10 6v4l2.5 2" /></g></symbol>
      <symbol id="i-key" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="6.5" cy="13.5" r="3.5" /><path d="m9 11 7.5-7.5M14 6l2 2M12 8l1.5 1.5" /></g></symbol>
      <symbol id="i-bot" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="6.5" width="13" height="10" rx="3" /><path d="M10 6.5v-3M8 3.5h4M7.5 11v1M12.5 11v1" /></g></symbol>
      <symbol id="i-terminal" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="3.5" width="15" height="13" rx="2" /><path d="m6 8 2.5 2L6 12M10.5 12.5H14" /></g></symbol>
      <symbol id="i-mail" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="2.5" y="4.5" width="15" height="11" rx="2" /><path d="m3 5.5 7 5.5 7-5.5" /></g></symbol>
      <symbol id="i-archive" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="3.5" width="15" height="4" rx="1" /><path d="M4 7.5V15a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 15V7.5M8 11h4" /></g></symbol>
      <symbol id="i-ticket" viewBox="0 0 20 20"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h11A1.5 1.5 0 0 1 17 6.5V8a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 13.5V12a2 2 0 0 0 0-4zM12 5v10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/></symbol>
      <symbol id="i-sparkle" viewBox="0 0 20 20"><path d="M10 2.5c.6 3.8 1.7 4.9 5.5 5.5-3.8.6-4.9 1.7-5.5 5.5-.6-3.8-1.7-4.9-5.5-5.5 3.8-.6 4.9-1.7 5.5-5.5zM15.5 13c.3 1.7.8 2.2 2.5 2.5-1.7.3-2.2.8-2.5 2.5-.3-1.7-.8-2.2-2.5-2.5 1.7-.3 2.2-.8 2.5-2.5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></symbol>
      <symbol id="i-eye" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" strokeLinejoin="round" /><circle cx="10" cy="10" r="2.5" /></g></symbol>
      <symbol id="i-settings" viewBox="0 0 20 20"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3.5 6h7M14.5 6h2M3.5 14h2M9.5 14h7" /><circle cx="12.5" cy="6" r="2" /><circle cx="7.5" cy="14" r="2" /></g></symbol>
  </svg>;
}

export function Icon({ name, className = "icon" }) {
  return <svg className={className} aria-hidden="true"><use href={`#i-${name}`} /></svg>;
}

export function Logo({ height = 30 }) {
  return <svg className="wm" style={{ height }} viewBox="0 0 344 72" role="img" aria-label="Genomap">
    <g fill="none" strokeLinecap="round" strokeWidth="6.5">
      <path className="i" d="M20 6C20 18 44 18 44 30C44 33.96 41.39 36.61 37.88 38.82M26.12 45.18C22.61 47.39 20 50.04 20 54" />
      <path className="b" d="M44 6C44 9.96 41.39 12.61 37.88 14.82M26.12 21.18C22.61 23.39 20 26.04 20 30C20 42 44 42 44 50" />
    </g>
    <circle className="n" cx="44" cy="53" r="7.5" />
    <g transform="translate(76 2)" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="6.5">
      <g className="i"><circle cx="16" cy="32" r="12.75" /><path d="M28.75 19.5V50A12.5 12.5 0 0 1 5 56" /><path d="M41.5 32H66.5A12.5 12.5 0 1 0 63 41" /><path d="M79.5 44.5V19.5M79.5 30A11 11 0 0 1 101.5 30V44.5" /><circle cx="125" cy="32" r="12.75" /><path d="M233.75 19.5V62" /><circle cx="246.5" cy="32" r="12.75" /></g>
      <g className="b"><path d="M150.5 44.5V19.5M150.5 29A9 9 0 0 1 168.5 29V44.5M168.5 29A9 9 0 0 1 186.5 29V44.5" /><circle cx="208" cy="32" r="12.75" /><path d="M220.75 19.5V44.5" /></g>
    </g>
  </svg>;
}

const GLYPH = { verified: "check", onchain: "knot", pending: null, failed: "bang" };

/** The trust vocabulary. Each state has its own edge and glyph, never color alone. */
export function Pill({ state, large = false, children }) {
  const { t } = useI18n();
  const label = children ?? t(`mark.${state === "onchain" ? "onchain" : state}`);
  return <span className={`gm-pill gm-pill--${state}${large ? " gm-pill--lg" : ""}`}>
    <span className="gm-pill__glyph">{GLYPH[state] ? <Icon name={GLYPH[state]} className="" /> : null}</span>
    {label}
  </span>;
}

export function Role({ kind }) {
  const { t } = useI18n();
  const cls = { winner: "gm-role--won", staff: "gm-role--staff", speaker: "gm-role--speaker" }[kind] ?? "";
  return <span className={`gm-role ${cls}`}>{t(`mark.${kind}`)}</span>;
}

/** A word with a plain-language tooltip. Opens on hover and on keyboard focus. */
export function Gloss({ term, children }) {
  const { raw } = useI18n();
  const entry = raw(`glossary.terms.${term}`);
  if (!entry) return children;
  return <span className="gm-gloss">
    <button type="button" className="gm-gloss__term">{children ?? entry[0]}</button>
    <span className="gm-gloss__tip" role="tooltip"><b>{entry[0]}</b>{entry[1]}</span>
  </span>;
}

/** Calm, three-part error: what happened, that data is safe, what to do. Keys come from copy.errors. */
export function ErrorNote({ code }) {
  const { t } = useI18n();
  if (!code) return null;
  const key = `errors.${code}`;
  const message = t(key);
  return <div className="gm-banner gm-banner--failed error-note" role="alert">
    <span className="error-note__glyph"><Icon name="bang" className="" /></span>
    <span>{message === key ? t("errors.unknown") : message}</span>
  </div>;
}

export function Toast({ title, detail, tone = "onchain", onClose }) {
  const { t } = useI18n();
  useEffect(() => {
    const id = setTimeout(onClose, 7000);
    return () => clearTimeout(id);
  }, [onClose]);
  return <div className={`gm-toast gm-toast--${tone} toast-dock`} role="status">
    <i className="gm-toast__dot" />
    <div><strong>{title}</strong>{detail ? <span>{detail}</span> : null}</div>
    <button type="button" onClick={onClose} aria-label={t("common.close")}><Icon name="x" /></button>
  </div>;
}

export function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  return [copied, async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard blocked: the text is still selectable */ }
  }];
}

export const shortAddress = (address) => (address ? `${address.slice(0, 6)}…${address.slice(-6)}` : "");
export const groupCode = (code) => code.replace(/(.{4})(?=.)/g, "$1-");
export const initials = (name = "") => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "G";

export function explorer(network, kind, id) {
  const net = network === "testnet" ? "testnet" : "public";
  return `https://stellar.expert/explorer/${net}/${kind}/${id}`;
}

export const shortHash = (hash = "") => (hash ? `${hash.slice(0, 6)}…${hash.slice(-4)}` : "");

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts from 0 to `value` once, on mount or when the value changes. Instant with reduced motion. */
export function useCountUp(value, duration = 700) {
  const [shown, setShown] = useState(() => (reduced() ? value : 0));
  useEffect(() => {
    if (reduced() || typeof value !== "number") { setShown(value); return undefined; }
    let raf = 0;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return shown;
}

/** Initials on a blaze stamp. Sizes: sm 32, md 44, lg 64, xl 88. */
export function Avatar({ name, size = "md" }) {
  return <span className={`avatar avatar--${size}`} aria-hidden="true">{initials(name)}</span>;
}

/** A role is not a trust state, so it never borrows the trust pills. */
export function RoleBadge({ role, recruiter = false }) {
  const { t } = useI18n();
  const icon = { learner: "trail", organizer: "calendar", moderator: "shield" }[role] ?? "user";
  return <span className="role-badges">
    <span className={`role-badge role-badge--${role}`}><Icon name={icon} />{t(`app.role.${role}`)}</span>
    {recruiter && role === "learner" ? <span className="role-badge role-badge--recruiter"><Icon name="bot" />{t("app.role.recruiter")}</span> : null}
  </span>;
}

export function CopyButton({ text, label, className = "gm-btn gm-btn--secondary gm-btn--sm", icon = "copy" }) {
  const { t } = useI18n();
  const [copied, copy] = useCopy();
  return <button type="button" className={`${className}${copied ? " is-copied" : ""}`} onClick={() => copy(text)} aria-live="polite">
    <Icon name={copied ? "check" : icon} className="icon" />{copied ? t("home.copied") : (label ?? t("home.copy"))}
  </button>;
}

/** The one page header for every app view. */
export function PageHeader({ kicker, title, lead, actions, id }) {
  return <header className="page-head">
    <div className="page-head__text">
      {kicker ? <span className="gm-label page-head__kicker">{kicker}</span> : null}
      <h1 id={id} className="page-head__title">{title}</h1>
      {lead ? <p className="page-head__lead">{lead}</p> : null}
    </div>
    {actions ? <div className="page-head__actions">{actions}</div> : null}
  </header>;
}

export function Stat({ label, value, icon, tone = "", hint }) {
  const shown = useCountUp(value);
  return <div className={`stat${tone ? ` stat--${tone}` : ""}`}>
    <span className="stat__label">{icon ? <Icon name={icon} /> : null}{label}</span>
    <b className="stat__value">{typeof value === "number" ? shown : value}</b>
    {hint ? <span className="stat__hint">{hint}</span> : null}
  </div>;
}

export function StatRow({ children, label }) {
  return <div className="stat-row" role="group" aria-label={label}>{children}</div>;
}

/** One empty state: a dashed path that leads to a future node. */
export function Empty({ title, children, action, quiet = false, icon, level = 3 }) {
  const Heading = `h${level}`;
  return <div className={`empty${quiet ? " empty--quiet" : ""}`}>
    {icon ? <span className="empty__icon"><Icon name={icon} /></span> : <svg className="empty__art" viewBox="0 0 120 64" fill="none" aria-hidden="true">
      <path d="M6 56c26 0 24-24 50-24s20-22 46-22" stroke="currentColor" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />
      <circle cx="108" cy="10" r="6.5" stroke="var(--blaze)" strokeWidth="2.5" strokeDasharray="3 4" />
    </svg>}
    {title ? <Heading className="empty__title">{title}</Heading> : null}
    {children ? <p className="empty__text">{children}</p> : null}
    {action ?? null}
  </div>;
}

export function Skeleton({ lines = 3, card = false }) {
  const { t } = useI18n();
  return <div className={`skeleton${card ? " skeleton--card" : ""}`} role="status" aria-label={t("common.loading")}>
    {Array.from({ length: lines }, (_, index) => <span key={index} className="gm-skel" style={{ width: `${100 - (index % 3) * 18}%` }} />)}
  </div>;
}

export const KIND_ICON = { attendance: "pin", winner: "trophy", staff: "badge", speaker: "mic" };

/** What someone did at an event: icon + word. Only "won" uses blaze. */
export function KindTag({ kind, plain = false }) {
  const { t } = useI18n();
  return <span className={`kind-tag kind-tag--${kind}${plain ? " kind-tag--plain" : ""}`}><Icon name={KIND_ICON[kind] ?? "pin"} />{t(`mark.${kind}`)}</span>;
}

/** Segmented control: a group of toggle buttons, one pressed at a time. */
export function Segmented({ label, options, value, onChange, size = "" }) {
  return <div className={`seg${size ? ` seg--${size}` : ""}`} role="group" aria-label={label}>
    {options.map(([key, text, icon]) => <button key={String(key)} type="button" aria-pressed={value === key}
      onClick={() => onChange(key)}>{icon ? <Icon name={icon} /> : null}<span>{text}</span></button>)}
  </div>;
}
