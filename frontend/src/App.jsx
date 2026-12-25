import { useEffect, useRef, useState } from "react";
import { onSessionChange, readSession } from "./api/auth";
import Account from "./pages/Account";
import Access from "./pages/Access";
import Dashboard from "./pages/Dashboard";
import SitePilot from "./components/SitePilot";
import Information from "./pages/Information";
import Landing, { sections } from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";

const params = new URLSearchParams(location.hash.slice(1));
const incoming = params.get("invite");
const support = new URLSearchParams(location.search).get("support") === "1";
if (incoming) {
  sessionStorage.setItem("pending-invitation", incoming);
  history.replaceState(null, "", location.pathname + location.search);
}

// Preserve bookmarks from the former single-page site.
if (location.pathname === "/" && Object.hasOwn(sections, location.hash.slice(1))) {
  history.replaceState(null, "", "/" + location.hash.slice(1) + location.search);
}
const routes = ["login", "register", "forgot", "profile", "customer"];
function publicPage() {
  const route = location.pathname.slice(1);
  if (["register","forgot","login"].includes(route)) return route;
  if (sessionStorage.getItem("pending-invitation")) return "customer";
  if (support || route === "profile") return "login";
  return routes.includes(route) ? route : "landing";
}

export default function App() {
  const path = useRef();
  path.current = location.pathname + location.search;
  const [session, setSession] = useState(undefined);
  const [token, setToken] = useState(() => sessionStorage.getItem("pending-invitation"));
  const [customer, setCustomer] = useState(Boolean(token) || support || location.pathname === "/customer" || new URLSearchParams(location.search).has("customer"));
  const [page, setPage] = useState(publicPage);
  const [expired, setExpired] = useState(false);
  function navigate(next) {
    if (next === "customer") setCustomer(true);
    const url = new URL(location.href);
    url.pathname = routes.includes(next) ? "/" + next : "/";
    if (customer && ["login","register","forgot"].includes(next)) url.searchParams.set("customer","1");
    history.pushState(null, "", url);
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
    function restore() {
      if (path.current !== location.pathname + location.search) location.reload();
    }
    window.addEventListener("popstate", restore);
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
        if (event !== "SIGNED_OUT") setPage(publicPage());
        if (event === "SIGNED_OUT") {
          sessionStorage.removeItem("support-track");
          history.replaceState(null, "", "/");
          setCustomer(Boolean(sessionStorage.getItem("pending-invitation")));
          setPage(sessionStorage.getItem("pending-invitation") ? "customer" : "landing");
        }
      } else if (event !== "TOKEN_REFRESHED" && event !== "USER_UPDATED") {
        setExpired(false);
        if (["/login", "/register", "/forgot"].includes(location.pathname)) {
          const url = new URL(location.href);
          url.pathname = "/";
          url.searchParams.delete("customer");
          history.replaceState(null, "", url);
        }
        setPage(sessionStorage.getItem("pending-invitation") ? "customer" : "dashboard");
      }
    });
    return () => {
      active = false;
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", captureInvite);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const title = document.querySelector("h1");
    const heading = title?.closest(".sp-hero") ? "Customer support on autopilot" : title?.textContent;
    document.title = (heading || "Home") + " | SupportPilot";
    title?.focus({ preventScroll: true });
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

  const section = location.pathname.slice(1);
  if ((section === "home" || Object.hasOwn(sections, section)) && !token && page !== "reset") {
    return <><Landing section={section === "home" ? undefined : section} signedIn={Boolean(session)} onNavigate={navigate} /><SitePilot /></>;
  }
  if (session && section === "profile") return <Account session={session} page="profile" onNavigate={navigate} />;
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
