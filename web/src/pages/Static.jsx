import React, { useId, useRef, useState } from "react";
import { CopyButton, Empty, Icon, PageHeader } from "../ui.jsx";
import { Page } from "../Shell.jsx";
import { Link } from "../lib/router.jsx";
import { useI18n } from "../lib/i18n.jsx";

export function Glossary() {
  const { t, raw } = useI18n();
  const terms = Object.entries(raw("glossary.terms"));
  return <Page narrow>
    <section className="view">
      <PageHeader kicker={t("glossary.tag")} title={t("glossary.title")} lead={t("glossary.lead")} />
      <dl className="gloss-list">
        {terms.map(([key, [name, definition]]) => <div key={key} id={key}><dt><span className="gloss-list__dot" aria-hidden="true" />{name}</dt><dd>{definition}</dd></div>)}
      </dl>
    </section>
  </Page>;
}

const SAMPLE = `{
  "name": "Valeria Soto",
  "username": "valeria",
  "wallet": "GDQ2…KM3L",
  "network": "testnet",
  "credentials": [
    {
      "kind": "winner",
      "title": "Hack Pacífico",
      "eventDate": "2026-10-12",
      "organizer": "Stellar LATAM",
      "status": "confirmed",
      "hash": "9f2c…e41a"
    }
  ]
}`;

/** Light syntax colour for the console: keys, strings, numbers, comments, the command. */
function paint(line) {
  const out = [];
  const re = /("(?:[^"\\]|\\.)*")(\s*:)?|(#.*$)|(https?:\/\/\S+)|\b(curl|claude|export)\b|\b(true|false|null|-?\d+(?:\.\d+)?)\b/g;
  let last = 0;
  for (const match of line.matchAll(re)) {
    if (match.index > last) out.push(line.slice(last, match.index));
    const [whole, str, colon, comment, url, cmd, num] = match;
    const cls = str ? (colon ? "t-key" : "t-str") : comment ? "t-com" : url ? "t-url" : cmd ? "t-cmd" : num ? "t-num" : "";
    out.push(<span key={match.index} className={cls}>{str ?? whole}</span>);
    if (colon) out.push(colon);
    last = match.index + whole.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/** One quiet console instead of three black blocks: tabs, line numbers, copy in one click. */
function Console({ label, tabs }) {
  const { t } = useI18n();
  const [active, setActive] = useState(0);
  const refs = useRef([]);
  const base = useId();
  const current = tabs[active];
  const onKey = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (event.key === "Home" || event.key === "End" || step) {
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (active + step + tabs.length) % tabs.length;
      setActive(next);
      refs.current[next]?.focus();
    }
  };
  return <div className="console">
    <div className="console__head">
      <div className="console__tabs" role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((tab, index) => <button key={tab.id} ref={(el) => { refs.current[index] = el; }} type="button" role="tab" id={`${base}-t${index}`}
          aria-selected={index === active} aria-controls={`${base}-p`} tabIndex={index === active ? 0 : -1} onClick={() => setActive(index)}>
          <Icon name={tab.icon} />{tab.label}</button>)}
      </div>
      <CopyButton text={current.text} className="gm-btn gm-btn--soft gm-btn--sm console__copy" />
    </div>
    <div className="console__panel" role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t${active}`}>
      <pre className="console__code" tabIndex={0} aria-label={current.label}>{current.text.split("\n").map((line, index) => <span key={`${active}-${index}`} className="console__line">{line ? paint(line) : " "}</span>)}</pre>
      <p className="console__note"><Icon name={current.noteIcon} />{current.note}</p>
    </div>
  </div>;
}

/** "Your agent → Genomap → Stellar": the whole API in one picture. Decorative; the captions carry the meaning. */
function FlowStrand() {
  return <svg className="flow__strand" viewBox="0 0 120 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path className="flow__ink" d="M0 12C20 12 20 3 40 3S60 21 80 21 100 12 120 12" />
    <path className="flow__blaze" d="M0 12C20 12 20 21 40 21S60 3 80 3 100 12 120 12" />
    <circle className="flow__knot" cx="60" cy="12" r="2.6" />
  </svg>;
}

function Flow() {
  const { t } = useI18n();
  const stations = [
    { key: "agent", tile: <Icon name="bot" />, title: t("dev.flow1"), d: t("dev.flow1d") },
    { key: "gm", tile: <svg viewBox="0 0 64 64" className="flow__mark" aria-hidden="true"><g fill="none" strokeLinecap="round" strokeWidth="6.5"><path className="i" d="M20 6C20 18 44 18 44 30C44 33.96 41.39 36.61 37.88 38.82M26.12 45.18C22.61 47.39 20 50.04 20 54" /><path className="b" d="M44 6C44 9.96 41.39 12.61 37.88 14.82M26.12 21.18C22.61 23.39 20 26.04 20 30C20 42 44 42 44 50" /></g><circle className="n" cx="44" cy="53" r="7.5" /></svg>, title: "Genomap", d: t("dev.flow2d") },
    { key: "stellar", tile: <Icon name="stellar" />, title: "Stellar", d: t("dev.flow3d") },
  ];
  const links = ["GET", "/verify"];
  return <figure className="flow gm-topo" aria-labelledby="flow-cap">
    <figcaption id="flow-cap" className="gm-sr">{t("dev.flowLabel")}</figcaption>
    <ol className="flow__list">
      {stations.map((station, index) => <React.Fragment key={station.key}>
        <li className={`flow__station flow__station--${station.key}`}>
          <span className="flow__tile">{station.tile}</span>
          <span className="flow__text"><b>{station.title}</b><span>{station.d}</span></span>
        </li>
        {index < links.length ? <li className="flow__link" aria-hidden="true"><FlowStrand /><code>{links[index]}</code></li> : null}
      </React.Fragment>)}
    </ol>
  </figure>;
}

export function Developers() {
  const { t } = useI18n();
  const origin = location.origin;
  const tabs = [
    { id: "req", icon: "terminal", label: t("dev.tabReq"), noteIcon: "lock", note: t("dev.noteReq"),
      text: `curl ${origin}/api/validate/valeria\n\n# ${t("verify.stellar")}\ncurl ${origin}/api/validate/valeria/verify` },
    { id: "res", icon: "list", label: t("dev.tabRes"), noteIcon: "stellar", note: t("dev.noteRes"), text: SAMPLE },
    { id: "mcp", icon: "bot", label: t("dev.tabMcp"), noteIcon: "eye", note: t("dev.mcpD"),
      text: JSON.stringify({ mcpServers: { genomap: { command: "node", args: ["/path/to/genomap/mcp/index.js"], env: { GENOMAP_URL: origin } } } }, null, 2) },
  ];
  return <Page>
    <div className="dev">
      <section className="dev__hero" aria-labelledby="dev-title">
        <div className="dev__intro">
          <span className="gm-label">{t("dev.tag")}</span>
          <h1 id="dev-title" className="gm-h1 dev-title">{t("dev.title")}</h1>
          <p className="gm-lede dev-lead">{t("dev.lead")}</p>
          <div className="row dev__cta">
            <Link className="gm-btn gm-btn--primary" to="/join">{t("dev.cta")} <Icon name="arrow" className="icon gm-btn__arrow" /></Link>
            <Link className="gm-btn gm-btn--soft" to="/validate"><Icon name="search" />{t("hero.validate")}</Link>
          </div>
        </div>
        <Flow />
      </section>
      <section className="dev__try" aria-labelledby="dev-try">
        <div className="dev__head">
          <h2 id="dev-try" className="dev__h2">{t("dev.tryTitle")}</h2>
          <p className="dev__sub">{t("dev.tryLead")}</p>
        </div>
        <Console label={t("dev.codeLabel")} tabs={tabs} />
      </section>
      <section className="dev__start" aria-labelledby="dev-start">
        <h2 id="dev-start" className="dev__h2">{t("dev.stepsTitle")}</h2>
        <ol className="dev-steps">
          {["s1", "s2", "s3"].map((key, index) => <li key={key}><span className="dev-steps__n">{index + 1}</span><b>{t(`dev.${key}`)}</b><span>{t(`dev.${key}d`)}</span></li>)}
        </ol>
        <p className="dev__fine">{t("dev.enterprise")}</p>
      </section>
    </div>
  </Page>;
}

export function NotFound() {
  const { t } = useI18n();
  return <Page narrow>
    <div className="notfound">
      <span className="gm-label">404 · {t("notFound.lead")}</span>
      <Empty level={1} title={t("notFound.title")} action={<div className="row notfound__actions">
        <Link className="gm-btn gm-btn--primary" to="/">{t("notFound.home")}</Link>
        <Link className="gm-btn gm-btn--soft" to="/validate"><Icon name="search" />{t("hero.validate")}</Link>
      </div>}>{t("notFound.d")}</Empty>
    </div>
  </Page>;
}
