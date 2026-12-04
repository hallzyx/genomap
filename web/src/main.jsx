import React, { useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/components.css";
import "./styles/app.css";
import "./styles/product.css";
import "./styles/flow.css";
import "./styles/profile.css";
import "./styles/landing.css";
import "./styles/backdrop.css";
import { Footer, Header } from "./Shell.jsx";
import { Sprite } from "./ui.jsx";
import { I18nProvider, useI18n } from "./lib/i18n.jsx";
import { SessionProvider } from "./lib/session.jsx";
import { ToastProvider } from "./kit.jsx";
import { usePath } from "./lib/router.jsx";
import { Landing } from "./pages/Landing.jsx";
import { Auth } from "./pages/Auth.jsx";
import { Connect } from "./pages/Agents.jsx";
import { Home } from "./pages/Home.jsx";
import { Profile, Validate } from "./pages/Validate.jsx";
import { Developers, Glossary, NotFound } from "./pages/Static.jsx";

function Routes() {
  const path = usePath();
  const { lang } = useI18n();
  const [, first, rest] = path.split("/");
  // Public profiles set their own title (the builder's name) once loaded.
  useEffect(() => { if (!((first === "v" || first === "p") && rest)) document.title = "Genomap"; }, [path, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  switch (first ?? "") {
    case "": return <Landing />;
    case "join": return <Auth mode="join" />;
    case "signin": return <Auth mode="signin" />;
    case "app": return <Home />;
    case "oauth": return rest === "authorize" ? <Connect /> : <NotFound />;
    case "validate": return <Validate />;
    case "v": return rest ? <Profile query={decodeURIComponent(rest)} /> : <Validate />;
    case "p": return rest ? <Profile token={rest} /> : <NotFound />;
    case "developers": return <Developers />;
    case "glossary": return <Glossary />;
    default: return <NotFound />;
  }
}

createRoot(document.getElementById("root")).render(
  <I18nProvider>
    <SessionProvider>
      <ToastProvider>
        <Sprite />
        <Header />
        <Routes />
        <Footer />
      </ToastProvider>
    </SessionProvider>
  </I18nProvider>,
);
