import { useEffect, useState } from "react";
import { onSessionChange, readSession } from "./api/auth";
import Account from "./pages/Account";
import Access from "./pages/Access";
import Dashboard from "./pages/Dashboard";
import SitePilot from "./components/SitePilot";
import Information from "./pages/Information";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";

const params = new URLSearchParams(location.hash.slice(1));
const incoming = params.get("invite");
const support = new URLSearchParams(location.search).get("support") === "1";
if (incoming) {
  sessionStorage.setItem("pending-invitation", incoming);
  history.replaceState(null, "", location.pathname + location.search);
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [token, setToken] = useState(() => sessionStorage.getItem("pending-invitation"));
  const [customer, setCustomer] = useState(Boolean(token) || support);
  const [page, setPage] = useState(token ? "customer" : support ? "login" : "landing");
  const [expired, setExpired] = useState(false);
  function navigate(next) {
    if (next === "customer") setCustomer(true);
    setPage(next);
  }
  function finish(id) {
    sessionStorage.removeItem("pending-invitation");
    setToken(null);
    const url = new URL(location.origin);
    if (id) url.searchParams.set("workspace", id);
    history.replaceState(null, "", url);
    setPage(session ? "dashboard" : "landing");
    if (!id) setCustomer(false);
  }

  useEffect(() => {
    let active = true;
    let changed = false;
    readSession()
      .then((nextSession) => active && !changed && setSession(nextSession))
      .catch(() => active && !changed && setSession(null));
    function captureInvite() {
      const link = new URLSearchParams(location.hash.slice(1));
      if (link.has("invite") || link.has("track")) location.reload();
    }
    window.addEventListener("hashchange", captureInvite);
    const unsubscribe = onSessionChange((nextSession, event) => {
      if (!active) return;
      changed = true;
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setPage("reset");
      else if (!nextSession) {
        setPage(sessionStorage.getItem("pending-invitation") ? "customer" : support && event !== "SIGNED_OUT" ? "login" : "landing");
        if (event === "SIGNED_OUT") {
          sessionStorage.removeItem("support-track");
          history.replaceState(null, "", "/");
          setCustomer(Boolean(sessionStorage.getItem("pending-invitation")));
        }
      } else if (event !== "TOKEN_REFRESHED" && event !== "USER_UPDATED") {
        setExpired(false);
        setPage(sessionStorage.getItem("pending-invitation") ? "customer" : "dashboard");
      }
    });
    return () => {
      active = false;
      window.removeEventListener("hashchange", captureInvite);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.querySelector("h1")?.focus();
  }, [page, session?.user.id]);

  useEffect(() => {
    function denied({ detail }) {
      if (!session || detail.user !== session.user.id || detail.status !== 401) return;
      setExpired(true);
      setSession(null);
      setPage("login");
    }
    window.addEventListener("access-denied", denied);
    return () => window.removeEventListener("access-denied", denied);
  }, [session]);

  if (["/privacy", "/terms"].includes(location.pathname)) {
    return <><Information privacy={location.pathname === "/privacy"} /><SitePilot /></>;
  }

  if (session === undefined) {
    return <main className="app-shell centered"><p role="status">Restoring your secure session…</p></main>;
  }

  if (page === "forgot" || (session && ["reset", "profile"].includes(page))) {
    return <Account key={session?.user.id || page} session={session} page={page} onNavigate={navigate} />;
  }
  if (page === "customer" || (session && token)) {
    return <Access key={session?.user.id} session={session} token={token} navigate={navigate} finish={finish} />;
  }
  if (session) {
    return <Dashboard key={session.user.id} session={session} customer={customer} onProfile={() => navigate("profile")} />;
  }

  if (page === "login") return <Login expired={expired} onNavigate={navigate} />;
  if (page === "register") return <Register customer={customer} onNavigate={navigate} />;
  return <><Landing onNavigate={navigate} /><SitePilot /></>;
}
