import { useEffect, useState } from "react";
import { onSessionChange, readSession } from "./api/auth";
import SessionGate from "./components/SessionGate";
import Dashboard from "./pages/Dashboard";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";

export default function App() {
  const [session, setSession] = useState(undefined);
  const [page, setPage] = useState("landing");

  useEffect(() => {
    let active = true;
    readSession()
      .then((nextSession) => active && setSession(nextSession))
      .catch(() => active && setSession(null));
    const unsubscribe = onSessionChange((nextSession) => {
      setSession(nextSession);
      setPage(nextSession ? "dashboard" : "landing");
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (session === undefined) {
    return <main className="app-shell centered"><p>Restoring your secure session…</p></main>;
  }

  if (session) {
    return <Dashboard session={session} onNavigate={setPage} />;
  }

  if (page === "login") return <Login onNavigate={setPage} />;
  if (page === "register") return <Register onNavigate={setPage} />;
  return <Landing onNavigate={setPage} />;
}
