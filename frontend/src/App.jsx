import { useEffect, useState } from "react";
import { onSessionChange, readSession } from "./api/auth";
import Dashboard from "./pages/Dashboard";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";

export default function App() {
  const [session, setSession] = useState(undefined);
  const [page, setPage] = useState("landing");

  useEffect(() => {
    let active = true;
    let changed = false;
    readSession()
      .then((nextSession) => active && !changed && setSession(nextSession))
      .catch(() => active && !changed && setSession(null));
    const unsubscribe = onSessionChange((nextSession) => {
      if (!active) return;
      changed = true;
      setSession(nextSession);
      setPage(nextSession ? "dashboard" : "landing");
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.querySelector("h1")?.focus();
  }, [page, session?.user.id]);

  if (session === undefined) {
    return <main className="app-shell centered"><p role="status">Restoring your secure session…</p></main>;
  }

  if (session) {
    return <Dashboard key={session.user.id} session={session} />;
  }

  if (page === "login") return <Login onNavigate={setPage} />;
  if (page === "register") return <Register onNavigate={setPage} />;
  return <Landing onNavigate={setPage} />;
}
