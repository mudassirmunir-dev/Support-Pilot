import { useEffect, useState } from "react";
import { publicPost } from "../api/public";

// The email fragment never enters routing history or the authenticated client.
const incoming = new URLSearchParams(location.hash.slice(1)).get("track");
if (incoming) {
  history.replaceState(null, "", "/track");
  sessionStorage.setItem("support-track", incoming);
}

export default function Tracking() {
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    function switchLink() {
      if (new URLSearchParams(location.hash.slice(1)).has("track")) location.reload();
    }
    window.addEventListener("hashchange", switchLink);
    function cleanup() {
      controller.abort();
      window.removeEventListener("hashchange", switchLink);
    }
    const token = sessionStorage.getItem("support-track");
    if (!token) {
      setError("Open the private link in your email.");
      return cleanup;
    }
    publicPost("/track", { token }, controller.signal).then(data => {
      if (!controller.signal.aborted) setTicket(data);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Tracking unavailable. The link may have expired.");
    });
    return cleanup;
  }, [attempt]);
  return <main className="app-shell reading">
    <h1>Private ticket tracking</h1>
    {ticket ? <>
      <h2>Ticket {ticket.reference} · {ticket.status}</h2>
      <p>{ticket.question}</p>
      {!ticket.events.length && <p>Waiting for a reply.</p>}
      {ticket.events.map(event => <p className="ticket-reply" key={event.id}>
        <b>{event.author_role} · {event.action}</b>{event.text}
      </p>)}
    </> : error ? <p role="alert">{error}</p> : <p role="status">Checking your link…</p>}
    <div className="actions">
      <button className="button primary" onClick={() => {
        setTicket(null); setError(""); setAttempt(n => n + 1);
      }}>Refresh ticket</button>
      <button className="text-button" onClick={() => {
        sessionStorage.removeItem("support-track"); location.replace("/");
      }}>Close private view</button>
    </div>
  </main>;
}
