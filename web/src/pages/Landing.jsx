import React, { useEffect, useId, useRef, useState } from "react";
import { Avatar, Icon, KIND_ICON, Pill } from "../ui.jsx";
import { Link } from "../lib/router.jsx";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";
import { cancelTrail, drawTrail, heroLayouts } from "../lib/trail.js";

function HeroMap() {
  const { raw, lang } = useI18n();
  const svg = useRef(null);
  const paint = (instant) => {
    const wide = innerWidth >= 1024;
    drawTrail(svg.current, wide ? heroLayouts.wide : heroLayouts.narrow, raw("hero.events"), { instant });
  };
  useEffect(() => {
    const node = svg.current;
    paint(false);
    let timer;
    const onResize = () => { clearTimeout(timer); timer = setTimeout(() => paint(true), 150); };
    addEventListener("resize", onResize);
    window.__gmReplay = () => paint(false);
    return () => { removeEventListener("resize", onResize); clearTimeout(timer); cancelTrail(node); delete window.__gmReplay; };
  }, [lang]);
  return <div className="hero__map" aria-hidden="true"><svg ref={svg} /></div>;
}

/* ==========================================================================
   Below the hero: the story. Problem -> fix -> how -> a day at an event ->
   roles -> benefits -> trust -> agents -> call to action.
   Mockups are illustrative (aria-hidden); the text around them says the same thing.
   ========================================================================== */

const KINDS = ["attendance", "winner", "staff", "speaker"];
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scroll reveal + soft parallax + the story line. One observer, one rAF-throttled scroll handler. */
function useLandingMotion() {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const items = root.querySelectorAll("[data-reveal]");
    if (reducedMotion() || !("IntersectionObserver" in window)) {
      items.forEach((node) => node.classList.add("is-in"));
      return undefined;
    }
    root.dataset.motion = "on";
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      io.unobserve(entry.target);
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    items.forEach((node) => io.observe(node));

    const pars = [...root.querySelectorAll("[data-par]")];
    const line = root.querySelector(".lp-story-wrap");
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = innerHeight;
      for (const el of pars) {
        const box = (el.parentElement ?? el).getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) continue;
        const offset = box.top + box.height / 2 - vh / 2;
        el.style.setProperty("--py", `${(-offset * Number(el.dataset.par || 0.08)).toFixed(1)}px`);
      }
      if (line) {
        const box = line.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (vh * 0.62 - box.top) / box.height));
        line.style.setProperty("--p", progress.toFixed(3));
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      delete root.dataset.motion;
    };
  }, []);
  return ref;
}

/** Counts up once when it scrolls into view. Static under reduced motion. */
function Count({ to, total }) {
  const ref = useRef(null);
  const [value, setValue] = useState(() => (reducedMotion() ? to : 0));
  useEffect(() => {
    const node = ref.current;
    if (reducedMotion() || !("IntersectionObserver" in window)) { setValue(to); return undefined; }
    let frame;
    let timer;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = () => {
        const p = Math.min(1, Math.max(0, (performance.now() - start) / 1300));
        setValue(Math.round(to * (1 - (1 - p) ** 3)));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      // rAF pauses in background tabs: always land on the real number.
      timer = setTimeout(() => { cancelAnimationFrame(frame); setValue(to); }, 1400);
    }, { threshold: 0.4 });
    io.observe(node);
    return () => { io.disconnect(); cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [to]);
  return <span ref={ref}>{value}{total ? <small>/{total}</small> : null}</span>;
}

/* ---- Small illustrations ------------------------------------------------ */

// A deterministic, decorative QR-like pattern (not a real code).
const QR_PATH = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const finder = (x, y) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  let d = finder(0, 0) + finder(14, 0) + finder(0, 14);
  for (let y = 0; y < 21; y += 1) {
    for (let x = 0; x < 21; x += 1) {
      const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (!inFinder && rnd() > 0.5) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return d;
})();

function Qr({ className = "" }) {
  return <svg className={`lp-qr ${className}`} viewBox="-1.5 -1.5 24 24" aria-hidden="true" focusable="false">
    <rect x="-1.5" y="-1.5" width="24" height="24" rx="2" fill="#fff" />
    <path d={QR_PATH} fill="#14121F" fillRule="evenodd" />
  </svg>;
}

function Fingerprint({ className = "lp-fp" }) {
  const rings = [[5, 7, 10], [9, 12, 18], [13, 17, 26], [17, 22, 34], [21, 27, 44], [25, 32, 52]];
  return <svg className={className} viewBox="-30 -36 60 72" aria-hidden="true" focusable="false">
    {rings.map(([rx, ry, dash], index) => <ellipse key={rx} rx={rx} ry={ry} style={{ "--d": dash, animationDelay: `${index * 0.12}s` }} />)}
  </svg>;
}

function KindChip({ kind }) {
  const { t } = useI18n();
  return <span className={`lp-kind lp-k--${kind}`}><Icon name={KIND_ICON[kind]} />{t(`mark.${kind}`)}</span>;
}

/** Two strands that cross at every mark: the Genomap motif, small. */
function MiniHelix({ kinds }) {
  const step = 40;
  const end = 20 + step * (kinds.length - 1);
  let a = "M20 30", b = "M20 30";
  for (let x = 20; x < end; x += step) { a += ` Q${x + step / 2} 4 ${x + step} 30`; b += ` Q${x + step / 2} 56 ${x + step} 30`; }
  return <svg className="lp-helix" viewBox={`0 0 ${end + 20} 60`} aria-hidden="true" focusable="false">
    <path className="lp-helix__b" d={b} pathLength="1" />
    <path className="lp-helix__a" d={a} pathLength="1" />
    {kinds.map((kind, index) => <circle key={index} className={`lp-k--${kind}`} cx={20 + index * step} cy="30" r="7" style={{ "--i": index }} />)}
  </svg>;
}

function PhoneQr() {
  const { t } = useI18n();
  return <div className="lp-phone" data-theme="light" aria-hidden="true">
    <span className="lp-phone__notch" />
    <span className="lp-phone__label">{t("land.how.qrTitle")}</span>
    <span className="lp-phone__qr"><Qr /><span className="lp-beam" /></span>
    <b className="lp-phone__user">@valeria</b>
  </div>;
}

/** The organizer's check-in pass, in the same language as the real ticket (Organizer.jsx, .tk*). */
function MiniTicket({ compact = false }) {
  const { t } = useI18n();
  return <div className={`lp-tk${compact ? " lp-tk--compact" : ""}`} data-theme="light" aria-hidden="true">
    <div className="lp-tk__stub">
      <Fingerprint className="lp-fp lp-tk__fp" />
      <span className="lp-tk__kicker">{t("organizer.passLabel")}</span>
      <span className="lp-tk__who"><small>{t("organizer.signedFor")}</small><b>@valeria</b></span>
      <span className="lp-tk__state">✓ {t("organizer.stSigned")}</span>
    </div>
    {compact ? null : <div className="lp-tk__main">
      <div className="lp-tk__bar"><Icon name="stellar" /><b>GENOMAP</b><span>Stellar Codember Perú</span></div>
      <div className="lp-tk__body">
        <span className="lp-tk__label"><i>2</i>{t("organizer.step2")}</span>
        <div className="lp-tk__tiles">
          {KINDS.map((kind) => <span key={kind} className={`lp-tk__tile lp-k--${kind}${kind === "attendance" ? " is-on" : ""}`}>
            <span className="lp-tk__ico"><Icon name={KIND_ICON[kind]} /></span>{t(`mark.${kind}`)}
          </span>)}
        </div>
        <span className="lp-tk__go"><Icon name="check" />{t("organizer.issue")}</span>
      </div>
    </div>}
  </div>;
}

function MarkCard() {
  const { t } = useI18n();
  const id = useId().replace(/[^\w-]/g, "");
  return <div className="lp-mark" data-theme="light" aria-hidden="true">
    <div className="lp-mark__top">
      <span className="lp-seal">
        <svg className="lp-seal__ring" viewBox="0 0 100 100" focusable="false">
          <defs><path id={`seal-${id}`} d="M50 50m-39 0a39 39 0 1 1 78 0a39 39 0 1 1-78 0" /></defs>
          <text><textPath href={`#seal-${id}`} textLength="242" lengthAdjust="spacing">{`${t("mark.stamp.onchain")} · GENOMAP · `}</textPath></text>
        </svg>
        <Icon name="stellar" />
      </span>
      <span className="lp-mark__head">
        <span className="lp-mark__kicker">{t("mark.sheetKicker")}</span>
        <span className="lp-mark__event">Stellar Codember Perú</span>
        <span className="lp-mark__place"><Icon name="pin" />{t("land.solution.cardPlace")}</span>
      </span>
    </div>
    <div className="lp-mark__row"><KindChip kind="attendance" /><Pill state="onchain">{t("mark.onchain")}</Pill></div>
    <dl className="lp-mark__meta">
      <div><dt>{t("mark.person")}</dt><dd>@valeria</dd></div>
      <div><dt>{t("mark.signedBy")}</dt><dd>{t("land.solution.cardOrg")}</dd></div>
      <div><dt>{t("mark.proof")}</dt><dd className="lp-mono">9f3a…c21e</dd></div>
    </dl>
  </div>;
}

const PROFILE_KINDS = ["attendance", "attendance", "speaker", "attendance", "winner", "attendance", "winner"];

function ProfileCard() {
  const { t, raw } = useI18n();
  const labels = raw("land.gains.stats");
  const stats = [[7], [2], [7, 7], [5]];
  return <div className="lp-profile" data-theme="light" aria-hidden="true">
    <div className="lp-profile__band">
      <Avatar name={t("land.gains.name")} size="lg" />
      <span className="lp-profile__id"><b>{t("land.gains.name")}</b><span>@valeria</span></span>
      <Pill state="onchain" />
    </div>
    <div className="lp-profile__stats">
      {stats.map(([to, total], index) => <span key={labels[index]}><b><Count to={to} total={total} /></b><small>{labels[index]}</small></span>)}
    </div>
    <MiniHelix kinds={PROFILE_KINDS} />
    <span className="lp-profile__since">{t("validate.publicTrail")} · {t("land.gains.since")}</span>
  </div>;
}

function Lookup() {
  const { t } = useI18n();
  return <div className="lp-lookup" data-theme="light" aria-hidden="true">
    <div className="lp-lookup__search"><Icon name="search" /><span>@valeria</span><b>{t("validate.go")}</b></div>
    <div className="lp-lookup__res">
      <Avatar name={t("land.gains.name")} />
      <span className="lp-profile__id"><b>{t("land.gains.name")}</b><span>{t("validate.publicTrail")}</span></span>
      <Pill state="onchain" />
    </div>
    <ul className="lp-lookup__facts">
      {[["attendance", 4], ["winner", 2], ["speaker", 1]].map(([kind, n]) => <li key={kind}><span className={`lp-dot lp-k--${kind}`} />{t(`validate.facts.${kind}`, { n })}</li>)}
    </ul>
    <div className="lp-okbar"><Icon name="check" />{t("verify.match")}</div>
  </div>;
}

function VerifyMini() {
  const { t } = useI18n();
  const rows = [["Stellar Codember Perú", "winner"], ["Stellar Codember Perú", "attendance"], ["Soroban Bootcamp", "speaker"]];
  return <div className="lp-verify" data-theme="light" aria-hidden="true">
    <div className="lp-verify__title"><Icon name="shield" />{t("verify.title")}</div>
    <div className="lp-verify__grid">
      <span className="lp-verify__th">{t("verify.colMark")}</span><span className="lp-verify__th">{t("verify.genomap")}</span><span className="lp-verify__th">{t("verify.stellar")}</span>
      {rows.map(([event, kind], index) => <React.Fragment key={kind}>
        <span className="lp-verify__mark" style={{ "--i": index }}><b>{event}</b><KindChip kind={kind} /></span>
        <span className="lp-tickc" style={{ "--i": index }}><Icon name="check" /></span>
        <span className="lp-tickc lp-tickc--chain" style={{ "--i": index }}><Icon name="stellar" /></span>
      </React.Fragment>)}
    </div>
    <div className="lp-okbar"><Icon name="check" />{t("land.trust.verifyOk")}</div>
    <p className="lp-verify__rule">{t("verify.stellarWins")}</p>
  </div>;
}

function Chain() {
  return <div className="lp-chain" aria-hidden="true">
    <span className="lp-block">#41</span><span className="lp-block">#42</span>
    <span className="lp-block lp-block--new"><Icon name="stellar" /><i className="lp-ripple" /></span>
  </div>;
}

function LinkCard() {
  const { t } = useI18n();
  return <div className="lp-linkcard" data-theme="light" aria-hidden="true">
    <div className="lp-linkcard__bar"><i /><i /><i /><span>genomap.app/v/valeria</span></div>
    <MiniHelix kinds={PROFILE_KINDS.slice(2)} />
    <span className="lp-okbar lp-okbar--sm"><Icon name="check" />{t("land.how.linkOk")}</span>
  </div>;
}

function BeatChip({ index }) {
  const { t } = useI18n();
  const chips = [
    <span className="lp-chip"><Qr className="lp-qr--xs" /><span>@valeria</span></span>,
    <span className="lp-chip lp-chip--blaze"><Icon name="ticket" /><span>{t("organizer.stSigned")} · {t("mark.attendance")}</span></span>,
    <span className="lp-chip"><Icon name="stellar" /><span className="lp-mono">tx 9f3a…c21e</span></span>,
    <span className="lp-chip lp-chip--gold"><Icon name="trophy" /><span>{t("mark.winner")}</span></span>,
    <span className="lp-chip"><Icon name="link" /><span className="lp-mono">genomap.app/v/valeria</span></span>,
    <span className="lp-chip"><Icon name="bot" /><span className="lp-mono">verify_builder · 7/7</span><Icon name="check" /></span>,
  ];
  return <div className="lp-beat__chip" aria-hidden="true">{chips[index]}</div>;
}

function Head({ id, num, tag, title, lede, center = false, children }) {
  return <header className={`lp-head${center ? " lp-head--center" : ""}`} data-reveal>
    <span className="gm-label lp-kicker">{num ? <span className="lp-kicker__num">{num}</span> : null}{tag}</span>
    <h2 id={id} className="gm-h2 lp-title">{title}</h2>
    {lede ? <p className="lp-lede">{lede}</p> : null}
    {children}
  </header>;
}

const Arrow = () => <Icon name="arrow" className="icon gm-btn__arrow" />;

/* ---- Sections ------------------------------------------------------------- */

function Ribbon() {
  const { t, raw } = useI18n();
  const events = raw("land.ribbon");
  const row = (hidden) => <ul className="lp-ribbon__list" aria-hidden={hidden || undefined}>
    {events.map(([name, place, kind]) => <li key={name + kind}>
      <span className={`lp-dot lp-k--${kind}`} /><b>{name}</b><span>{place}</span><em className={`lp-k--${kind}`}>{t(`mark.${kind}`)}</em>
    </li>)}
  </ul>;
  return <section className="lp-ribbon" data-theme="dark" aria-label={t("land.ribbonLabel")}>
    <div className="lp-ribbon__track">{row(false)}{row(true)}</div>
  </section>;
}

function Problem() {
  const { t } = useI18n();
  const p = (key) => t(`land.problem.${key}`);
  return <section className="lp-sec lp-problem" aria-labelledby="lp-problem-title">
    <span className="lp-glow lp-glow--snag" data-par="0.06" aria-hidden="true" />
    <div className="wrap">
      <Head id="lp-problem-title" num="01" tag={p("tag")} title={p("title")} lede={p("lede")} />
      <ul className="lp-evidence" role="list">
        <li className="lp-proof" data-reveal style={{ "--i": 0, "--rot": "-2deg" }}>
          <div className="lp-proof__art lp-shot" data-theme="light" aria-hidden="true">
            <span className="lp-shot__file">{p("shotFile")}</span>
            <span className="lp-shot__podium"><i style={{ "--h": "52%" }} /><i style={{ "--h": "82%" }} /><i style={{ "--h": "38%" }} /></span>
            <span className="lp-shot__crop" />
          </div>
          <span className="lp-flag"><Icon name="bang" />{p("shotFlag")}</span>
          <h3>{p("shot")}</h3>
          <p>{p("shotD")}</p>
        </li>
        <li className="lp-proof" data-reveal style={{ "--i": 1, "--rot": "1.5deg" }}>
          <div className="lp-proof__art lp-pdf" data-theme="light" aria-hidden="true">
            <span className="lp-pdf__page">
              <span className="lp-pdf__title">{p("pdfDoc")}</span>
              <span className="lp-pdf__name"><mark>{p("pdfName")}</mark><i className="lp-caret" /></span>
              <span className="lp-pdf__lines"><i /><i /><i /></span>
              <span className="lp-pdf__seal">?</span>
            </span>
            <span className="lp-pdf__tag">PDF</span>
          </div>
          <span className="lp-flag"><Icon name="bang" />{p("pdfFlag")}</span>
          <h3>{p("pdf")}</h3>
          <p>{p("pdfD")}</p>
        </li>
        <li className="lp-proof" data-reveal style={{ "--i": 2, "--rot": "-1deg" }}>
          <div className="lp-proof__art lp-talk" data-theme="light" aria-hidden="true">
            <span className="lp-bubble lp-bubble--q">{p("chatQ")}</span>
            <span className="lp-bubble lp-bubble--a"><b>Diego</b>{p("chatA")}</span>
            <span className="lp-bubble lp-bubble--typing"><i /><i /><i /></span>
          </div>
          <span className="lp-flag"><Icon name="bang" />{p("wordFlag")}</span>
          <h3>{p("word")}</h3>
          <p>{p("wordD")}</p>
        </li>
      </ul>
      <p className="lp-punch" data-reveal><span className="lp-punch__line" aria-hidden="true" />{p("punch")}</p>
    </div>
  </section>;
}

function Solution() {
  const { t, raw } = useI18n();
  const s = (key) => t(`land.solution.${key}`);
  const rows = raw("land.solution.rows");
  return <section className="lp-sec lp-sec--sunk lp-solution" aria-labelledby="lp-solution-title">
    <div className="wrap">
      <div className="lp-solution__grid">
        <div>
          <Head id="lp-solution-title" num="02" tag={s("tag")} title={s("title")} lede={s("lede")} />
          <ol className="lp-points" role="list">
            {[["badge", "p1"], ["stellar", "p2"], ["key", "p3"]].map(([icon, key], index) => <li key={key} data-reveal style={{ "--i": index }}>
              <span className="lp-points__ico"><Icon name={icon} /></span>
              <div><h3>{s(key)}</h3><p>{s(`${key}d`)}</p></div>
            </li>)}
          </ol>
        </div>
        <div className="lp-mark-stage" data-reveal>
          <span className="lp-badge lp-mark-stage__badge"><Icon name="sparkle" />{t("land.example")}</span>
          <div className="lp-mark-stage__card"><MarkCard /></div>
          <span className="lp-float lp-float--a" data-par="0.05" aria-hidden="true"><Pill state="verified" large /></span>
          <span className="lp-float lp-float--b" data-par="-0.05" aria-hidden="true"><span className="lp-chip"><Icon name="stellar" /><span className="lp-mono">tx 9f3a…c21e</span></span></span>
        </div>
      </div>

      <section className="lp-vs" aria-labelledby="lp-vs-title">
        <h3 id="lp-vs-title" className="lp-vs__title" data-reveal>{s("compareTitle")}</h3>
        <div className="lp-vs__cols">
          {[["before", 1], ["after", 2]].map(([side, col]) => <div key={side} className={`lp-vs__col lp-vs__col--${side}`} data-theme={side === "after" ? "dark" : undefined} data-reveal style={{ "--i": col - 1 }}>
            <h4 className="lp-vs__head">{side === "after" ? <Icon name="stellar" /> : null}{s(side)}</h4>
            <dl>
              {rows.map((row) => <div key={row[0]}>
                <dt>{row[0]}</dt>
                <dd><span className="lp-vs__mark" aria-hidden="true"><Icon name={side === "after" ? "check" : "x"} /></span>{row[col]}</dd>
              </div>)}
            </dl>
          </div>)}
          <span className="lp-vs__arrow" aria-hidden="true"><Icon name="arrow" /></span>
        </div>
      </section>
    </div>
  </section>;
}

function How() {
  const { t, raw } = useI18n();
  const steps = raw("land.how.steps");
  const art = [<PhoneQr />, <MiniTicket compact />, <Chain />, <LinkCard />];
  return <section className="lp-sec lp-how gm-topo" aria-labelledby="lp-how-title">
    <div className="wrap">
      <Head id="lp-how-title" num="03" tag={t("land.how.tag")} title={t("land.how.title")} lede={t("land.how.lede")} />
      <ol className="lp-steps" role="list">
        {steps.map(([title, body], index) => <li className="lp-step" key={title} data-reveal style={{ "--i": index }}>
          <div className="lp-step__art">{art[index]}</div>
          <div className="lp-step__text">
            <span className="lp-step__num">{t("land.step")} 0{index + 1}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        </li>)}
      </ol>
    </div>
  </section>;
}

function Story() {
  const { t, raw } = useI18n();
  const beats = raw("land.story.beats");
  const tone = ["builder", "organizer", "chain", "builder", "builder", "recruiter"];
  return <section className="lp-sec lp-sec--night lp-story-sec" data-theme="dark" aria-labelledby="lp-story-title">
    <div className="wrap">
      <Head id="lp-story-title" num="04" tag={t("land.story.tag")} title={t("land.story.title")} lede={t("land.story.lede")} center>
        <span className="lp-badge"><Icon name="sparkle" />{t("land.exampleStory")}</span>
      </Head>
      <div className="lp-story-wrap">
        <span className="lp-story__line" aria-hidden="true"><i /></span>
        <ol className="lp-story" role="list">
          {beats.map(([time, who, title, body], index) => <li className={`lp-beat lp-beat--${tone[index]}`} key={title} data-reveal>
            <span className="lp-beat__node" aria-hidden="true" />
            <span className="lp-beat__time">{time}</span>
            <div className="lp-beat__card">
              <span className="lp-beat__who">{who}</span>
              <h3>{title}</h3>
              <p>{body}</p>
              <BeatChip index={index} />
            </div>
          </li>)}
        </ol>
      </div>
    </div>
  </section>;
}

const ROLES = [["builder", "user"], ["organizer", "ticket"], ["recruiter", "search"]];

function Roles({ start }) {
  const { t, raw } = useI18n();
  const [active, setActive] = useState("builder");
  const tabs = useRef([]);
  const onKey = (event, index) => {
    const last = ROLES.length - 1;
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(ROLES[next][0]);
    tabs.current[next]?.focus();
  };
  const ctas = {
    builder: <Link className="gm-btn gm-btn--primary gm-btn--lg" to={start}>{t("land.roles.builder.cta")} <Arrow /></Link>,
    organizer: <Link className="gm-btn gm-btn--primary gm-btn--lg" to={start}>{t("land.roles.organizer.cta")} <Arrow /></Link>,
    recruiter: <>
      <Link className="gm-btn gm-btn--primary gm-btn--lg" to="/validate"><Icon name="search" />{t("land.roles.recruiter.cta")}</Link>
      <Link className="gm-btn gm-btn--secondary gm-btn--lg" to="/developers"><Icon name="bot" />{t("land.roles.recruiter.cta2")}</Link>
    </>,
  };
  const art = { builder: <ProfileCard />, organizer: <MiniTicket />, recruiter: <Lookup /> };
  return <section className="lp-sec lp-roles" aria-labelledby="lp-roles-title">
    <div className="wrap">
      <Head id="lp-roles-title" num="05" tag={t("land.roles.tag")} title={t("land.roles.title")} lede={t("land.roles.lede")} />
      <div className="lp-tabs" role="tablist" aria-label={t("land.roles.tabsLabel")} data-reveal>
        {ROLES.map(([key, icon], index) => <button key={key} type="button" role="tab" className="lp-tab" id={`lp-tab-${key}`}
          aria-selected={active === key} aria-controls={`lp-panel-${key}`} tabIndex={active === key ? 0 : -1}
          ref={(node) => { tabs.current[index] = node; }} onClick={() => setActive(key)} onKeyDown={(event) => onKey(event, index)}>
          <Icon name={icon} />{t(`land.roles.${key}.name`)}
        </button>)}
      </div>
      {ROLES.map(([key]) => <div key={key} className="lp-panel" role="tabpanel" id={`lp-panel-${key}`} aria-labelledby={`lp-tab-${key}`} hidden={active !== key} tabIndex={0}>
        <div className="lp-panel__text">
          <h3 className="gm-h3 lp-panel__line">{t(`land.roles.${key}.line`)}</h3>
          <ul className="lp-checks" role="list">
            {raw(`land.roles.${key}.b`).map((item) => <li key={item}><span className="lp-check" aria-hidden="true"><Icon name="check" /></span>{item}</li>)}
          </ul>
          {key === "organizer" ? <p className="lp-panel__note"><Icon name="shield" />{t("land.roles.organizer.note")}</p> : null}
          <div className="lp-ctas">{ctas[key]}</div>
        </div>
        <div className="lp-panel__art">
          <span className="lp-badge">{t("land.example")}</span>
          {art[key]}
        </div>
      </div>)}
    </div>
  </section>;
}

function Gains() {
  const { t, raw } = useI18n();
  return <section className="lp-sec lp-sec--sunk lp-gains-sec" aria-labelledby="lp-gains-title">
    <div className="wrap">
      <Head id="lp-gains-title" num="06" tag={t("land.gains.tag")} title={t("land.gains.title")} />
      <ul className="lp-gains" role="list">
        {raw("land.gains.items").map(([icon, title, body], index) => <li className="lp-gain" key={title} data-reveal style={{ "--i": index % 3 }}>
          <span className="lp-gain__ico" aria-hidden="true"><Icon name={icon} /></span>
          <h3>{title}</h3>
          <p>{body}</p>
        </li>)}
      </ul>
    </div>
  </section>;
}

function Trust() {
  const { t, raw } = useI18n();
  return <section className="lp-sec lp-trust-sec" aria-labelledby="lp-trust-title">
    <div className="wrap">
      <div className="lp-trust__grid">
        <div>
          <Head id="lp-trust-title" num="07" tag={t("land.trust.tag")} title={t("land.trust.title")} lede={t("land.trust.lede")} />
          <ul className="lp-states" role="list">
            {["verified", "onchain", "pending", "failed"].map((state, index) => <li className={`lp-state lp-state--${state}`} key={state} data-reveal style={{ "--i": index }}>
              <Pill state={state} large>{t(`trust.${state}`)}</Pill>
              <p>{t(`trust.${state}D`)}</p>
            </li>)}
          </ul>
        </div>
        <div className="lp-trust__art" data-reveal>
          <span className="lp-badge">{t("land.example")}</span>
          <VerifyMini />
        </div>
      </div>
      <h3 className="lp-guards__title" data-reveal>{t("land.trust.guardsTitle")}</h3>
      <ul className="lp-guards" role="list">
        {raw("land.trust.guards").map(([icon, title, body], index) => <li key={title} data-reveal style={{ "--i": index }}>
          <span className="lp-guards__ico" aria-hidden="true"><Icon name={icon} /></span>
          <h4>{title}</h4>
          <p>{body}</p>
        </li>)}
      </ul>
    </div>
  </section>;
}

function Agents() {
  const { t, raw } = useI18n();
  const a = (key) => t(`land.agents.${key}`);
  const flowIcons = ["bot", "trail", "stellar"];
  return <section className="lp-sec lp-sec--night lp-sec--ink lp-agents" data-theme="dark" aria-labelledby="lp-agents-title">
    <div className="wrap lp-agents__grid">
      <div>
        <Head id="lp-agents-title" num="08" tag={a("tag")} title={a("title")} lede={a("lede")} />
        <ol className="lp-flow" role="list" aria-label={a("flowLabel")} data-reveal>
          {raw("land.agents.flow").map(([title, body], index) => <li key={title}>
            <span className="lp-flow__ico" aria-hidden="true"><Icon name={flowIcons[index]} /></span>
            <span><b>{title}</b><small>{body}</small></span>
          </li>)}
        </ol>
        <ul className="lp-checks lp-checks--sm" role="list" data-reveal>
          {raw("land.agents.points").map((item) => <li key={item}><span className="lp-check" aria-hidden="true"><Icon name="check" /></span>{item}</li>)}
        </ul>
        <div className="lp-ctas" data-reveal>
          <Link className="gm-btn gm-btn--primary gm-btn--lg" to="/developers"><Icon name="bot" />{a("cta")} <Arrow /></Link>
          <Link className="gm-btn gm-btn--secondary gm-btn--lg" to="/validate"><Icon name="search" />{a("cta2")}</Link>
        </div>
      </div>
      <figure className="lp-chat" data-reveal>
        <div className="lp-chat__bar" aria-hidden="true"><i /><i /><i /><span>{a("chatTitle")}</span></div>
        <div className="lp-chat__body">
          <p className="lp-msg lp-msg--you" style={{ "--i": 0 }}><b>{a("you")}</b>{a("ask")}</p>
          <p className="lp-tool" style={{ "--i": 1 }}><Icon name="terminal" /><code>validate_builder</code><span>{a("tool1r")}</span></p>
          <p className="lp-tool" style={{ "--i": 2 }}><Icon name="terminal" /><code>verify_builder</code><span>{a("tool2r")}</span><Icon name="check" className="icon lp-tool__ok" /></p>
          <p className="lp-msg lp-msg--agent" style={{ "--i": 3 }}><span className="lp-msg__bot" aria-hidden="true"><Icon name="bot" /></span>{a("answer")}</p>
        </div>
        <figcaption className="lp-chat__cap"><span className="lp-badge">{t("land.example")}</span></figcaption>
      </figure>
    </div>
  </section>;
}

/* Procedural double helix for the closing section: two sine strands, rungs, and
   "front" nodes. Drawn one period wider on each side so the drift loops seamlessly. */
const HELIX = (() => {
  const P = 400, A = 92, C = 160, from = -P, to = 1200 + P;
  const y = (x, s) => C + s * A * Math.sin((2 * Math.PI * x) / P);
  const strand = (s) => {
    let d = "";
    for (let x = from; x <= to; x += 8) d += `${d ? "L" : "M"}${x} ${y(x, s).toFixed(1)}`;
    return d;
  };
  const rungs = [];
  const nodes = [];
  for (let x = from; x <= to; x += 25) {
    const depth = Math.cos((2 * Math.PI * x) / P); // >0: strand A in front
    rungs.push({ x, y1: y(x, 1), y2: y(x, -1), o: 0.25 + 0.5 * Math.abs(Math.sin((2 * Math.PI * x) / P)) });
    if (Math.abs(depth) > 0.55) nodes.push({ x, y: y(x, depth > 0 ? 1 : -1), r: 3 + 3.5 * Math.abs(depth), k: nodes.length });
  }
  return { a: strand(1), b: strand(-1), rungs, nodes };
})();

function Helix({ className, par, id }) {
  return <svg className={className} data-par={par} viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-a`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#7A2E5E" /><stop offset=".45" stopColor="#FF6A2B" /><stop offset=".75" stopColor="#F2B84B" /><stop offset="1" stopColor="#7A2E5E" />
      </linearGradient>
      <linearGradient id={`${id}-b`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#F2B84B" /><stop offset=".5" stopColor="#7A2E5E" /><stop offset="1" stopColor="#FF6A2B" />
      </linearGradient>
    </defs>
    <g className="lp-final__drift">
      <g className="lp-final__rungs">
        {HELIX.rungs.map((r) => <line key={r.x} x1={r.x} x2={r.x} y1={r.y1} y2={r.y2} style={{ opacity: r.o }} />)}
      </g>
      <path className="lp-final__strand" d={HELIX.b} stroke={`url(#${id}-b)`} />
      <path className="lp-final__strand" d={HELIX.a} stroke={`url(#${id}-a)`} />
      <path className="lp-final__pulse" d={HELIX.a} pathLength="1000" />
      <path className="lp-final__pulse lp-final__pulse--b" d={HELIX.b} pathLength="1000" />
      <g className="lp-final__nodes">
        {HELIX.nodes.map((n) => <circle key={n.x} cx={n.x} cy={n.y} r={n.r} style={{ "--k": n.k % 7 }} />)}
      </g>
    </g>
  </svg>;
}

function Final({ start }) {
  const { t } = useI18n();
  return <section className="lp-sec lp-final" data-theme="dark" aria-labelledby="lp-final-title">
    <div className="lp-final__bg" aria-hidden="true">
      <span className="lp-final__orb lp-final__orb--blaze" data-par="0.16" />
      <span className="lp-final__orb lp-final__orb--plum" data-par="-0.1" />
      <span className="lp-final__orb lp-final__orb--gold" data-par="0.22" />
      <div className="lp-final__dna">
        <Helix className="lp-final__helix lp-final__helix--back" par="0.2" id="lp-hx-back" />
        <Helix className="lp-final__helix lp-final__helix--front" par="0.08" id="lp-hx-front" />
      </div>
    </div>
    <div className="wrap lp-final__inner" data-reveal>
      <span className="lp-tln"><span className="lp-tln__stub" aria-hidden="true"><i className="lp-tln__punch" /></span><span className="lp-tln__lab"><span className="lp-tln__txt">{t("land.final.tag")}</span></span></span>
      <h2 id="lp-final-title" className="lp-final__title">{t("land.final.title")}</h2>
      <p className="lp-final__lede">{t("land.final.lede")}</p>
      <div className="lp-final__ctas">
        <Link className="gm-btn gm-btn--lg lp-final__btn lp-final__btn--solid" to={start}>{t("hero.cta")} <Arrow /></Link>
        <Link className="gm-btn gm-btn--lg lp-final__btn lp-final__btn--light" to="/validate"><Icon name="search" />{t("hero.validate")}</Link>
        <Link className="gm-btn gm-btn--lg lp-final__btn lp-final__btn--outline" to={start}><Icon name="ticket" />{t("land.final.organizer")}</Link>
      </div>
    </div>
  </section>;
}

export function Landing() {
  const { t } = useI18n();
  const { data } = useSession();
  const motion = useLandingMotion();
  const start = data ? "/app" : "/join";
  return <>
    <section className="hero gm-topo" aria-labelledby="hero-title">
      <div className="wrap hero__text">
        <span className="gm-label hero__eyebrow"><span className="gm-node" /><span>{t("hero.eyebrow")}</span></span>
        <h1 id="hero-title" className="gm-display">{t("hero.a")} <em>{t("hero.b")}</em></h1>
        <p className="gm-lede">{t("hero.lede")}</p>
        <div className="hero__ctas">
          <Link className="gm-btn gm-btn--primary gm-btn--lg" to={data ? "/app" : "/join"}>{t("hero.cta")} <Icon name="arrow" className="icon gm-btn__arrow" /></Link>
          <Link className="gm-btn gm-btn--secondary gm-btn--lg" to="/validate"><Icon name="search" />{t("hero.validate")}</Link>
        </div>
      </div>
      <HeroMap />
      <p className="gm-label hero__coord" aria-hidden="true">{t("hero.coord")}<br />{t("hero.scale")}</p>
      <div className="hero__legend">
        <Pill state="onchain">{t("hero.onchain")}</Pill>
        <Pill state="verified">{t("hero.verified")}</Pill>
        <button className="gm-btn gm-btn--ghost gm-btn--sm" type="button" onClick={() => window.__gmReplay?.()}><Icon name="refresh" />{t("hero.replay")}</button>
      </div>
    </section>

    <div className="lp" ref={motion}>
      <Ribbon />
      <Problem />
      <Solution />
      <How />
      <Story />
      <Roles start={start} />
      <Gains />
      <Trust />
      <Agents />
      <Final start={start} />
    </div>
  </>;
}
