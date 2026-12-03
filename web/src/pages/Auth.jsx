import React, { useState } from "react";
import { ErrorNote, Icon } from "../ui.jsx";
import { Link, navigate } from "../lib/router.jsx";
import { api } from "../lib/api.js";
import { useI18n } from "../lib/i18n.jsx";
import { useSession } from "../lib/session.jsx";

export function Auth({ mode }) {
  const { t } = useI18n();
  const { reload } = useSession();
  const joining = mode === "join";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const email = String(form.get("email")).trim();
      const password = String(form.get("password"));
      if (joining) await api("/api/auth/sign-up/email", { body: { name: String(form.get("name")).trim(), email, password } });
      else await api("/api/auth/sign-in/email", { body: { email, password } });
      await reload();
      let back = null;
      try { back = sessionStorage.getItem("gm-return"); } catch { /* optional */ }
      navigate(back?.startsWith("/oauth/authorize?") ? back : "/app");
    } catch (failure) {
      setError(failure.code ?? "unknown");
      setBusy(false);
    }
  }

  return <main id="content" className="wrap page auth-page" tabIndex={-1}>
    <aside className="auth-side gm-topo" aria-hidden="true">
      <span className="gm-label hero__eyebrow"><span className="gm-node" /><span>{t("hero.eyebrow")}</span></span>
      <p className="auth-side__quote">{t("hero.a")} <em>{t("hero.b")}</em></p>
      <ul className="auth-side__list">
        {["s1", "s2", "s3"].map((key, index) => <li key={key}><span className={`gm-node${index === 1 ? " gm-node--verified" : index === 2 ? " gm-node--onchain" : ""}`} /><span><b>{t(`how.${key}`)}</b>{t(`how.${key}d`)}</span></li>)}
      </ul>
    </aside>
    <section className="auth gm-card gm-card--raised" aria-labelledby="auth-title">
      <div className="stack stack--tight">
        <span className="gm-label">{joining ? t("auth.joinKicker") : t("auth.signinKicker")}</span>
        <h1 id="auth-title" className="auth__title">{t(joining ? "auth.joinTitle" : "auth.signinTitle")}</h1>
        <p className="gm-body">{t(joining ? "auth.joinLead" : "auth.signinLead")}</p>
      </div>
      <form onSubmit={submit} className="card-stack">
        {joining ? <label className="gm-field">
          <span className="gm-field__label">{t("auth.name")}</span>
          <input className="gm-input" name="name" required maxLength={80} autoComplete="name" />
          <span className="gm-field__hint">{t("auth.nameHint")}</span>
        </label> : null}
        <label className="gm-field">
          <span className="gm-field__label">{t("auth.email")}</span>
          <input className="gm-input" name="email" type="email" required autoComplete="email" />
        </label>
        <label className="gm-field">
          <span className="gm-field__label">{t("auth.password")}</span>
          <input className="gm-input" name="password" type="password" required minLength={joining ? 12 : 1} maxLength={128}
            autoComplete={joining ? "new-password" : "current-password"} />
          {joining ? <span className="gm-field__hint">{t("auth.passwordHint")}</span> : null}
        </label>
        <ErrorNote code={error} />
        <button className="gm-btn gm-btn--primary gm-btn--lg gm-btn--block" disabled={busy}>
          {busy ? t("auth.working") : t(joining ? "auth.join" : "auth.signin")}{busy ? null : <Icon name="arrow" className="icon gm-btn__arrow" />}
        </button>
      </form>
      <p className="auth__switch gm-small">
        {t(joining ? "auth.haveAccount" : "auth.noAccount")}{" "}
        <Link className="gm-link" to={joining ? "/signin" : "/join"}>{t(joining ? "auth.signin" : "auth.join")}</Link>
      </p>
    </section>
  </main>;
}
