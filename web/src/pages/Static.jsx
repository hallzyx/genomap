import React from "react";
import { Empty, Icon, PageHeader } from "../ui.jsx";
import { Page } from "../Shell.jsx";
import { Snippet } from "./Agents.jsx";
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

export function Developers() {
  const { t } = useI18n();
  const origin = location.origin;
  return <Page>
    <div className="api">
      <section className="api__intro card-stack">
        <div className="stack stack--tight">
          <span className="gm-label">{t("dev.tag")}</span>
          <h1 className="gm-h1 dev-title">{t("dev.title")}</h1>
        </div>
        <p className="gm-lede dev-lead">{t("dev.lead")}</p>
        <ul className="facts facts--roomy">
          {["f1", "f2", "f3"].map((key) => <li key={key}><span className="gm-node gm-node--onchain" /><span><b>{t(`dev.${key}`)}</b> · {t(`dev.${key}d`)}</span></li>)}
        </ul>
        <ol className="dev-steps" aria-label={t("dev.stepsTitle")}>
          {["s1", "s2", "s3"].map((key, index) => <li key={key}><span className="num-steps__n">{index + 1}</span><span><b>{t(`dev.${key}`)}</b><span className="gm-small">{t(`dev.${key}d`)}</span></span></li>)}
        </ol>
        <div className="row">
          <Link className="gm-btn gm-btn--primary" to="/join">{t("dev.cta")} <Icon name="arrow" className="icon gm-btn__arrow" /></Link>
          <Link className="gm-btn gm-btn--secondary" to="/validate"><Icon name="search" />{t("hero.validate")}</Link>
        </div>
        <p className="gm-small">{t("dev.enterprise")}</p>
      </section>
      <div className="api__code">
        <section className="code-group" aria-labelledby="dev-ex">
          <h2 id="dev-ex" className="gm-label">{t("dev.example")}</h2>
          <Snippet text={`curl ${origin}/api/validate/valeria\n\n# ${t("verify.stellar")}\ncurl ${origin}/api/validate/valeria/verify`} />
        </section>
        <section className="code-group" aria-labelledby="dev-res">
          <h2 id="dev-res" className="gm-label">{t("dev.response")}</h2>
          <pre className="gm-code" tabIndex={0}>{SAMPLE}</pre>
        </section>
        <section className="code-group" aria-labelledby="dev-mcp">
          <h2 id="dev-mcp" className="gm-label">{t("dev.mcp")}</h2>
          <p className="gm-small">{t("dev.mcpD")}</p>
          <Snippet text={JSON.stringify({ mcpServers: { genomap: { command: "node", args: ["/path/to/genomap/mcp/index.js"], env: { GENOMAP_URL: origin } } } }, null, 2)} />
        </section>
      </div>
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
        <Link className="gm-btn gm-btn--secondary" to="/validate"><Icon name="search" />{t("hero.validate")}</Link>
      </div>}>{t("notFound.d")}</Empty>
    </div>
  </Page>;
}
