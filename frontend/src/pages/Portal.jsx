import { useEffect, useRef, useState } from "react";
import Conversation from "../components/Conversation";

const [, route, slug] = location.pathname.split("/");
const widget = route === "widget";
const api = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const unavailable = "This store is unavailable. Check the link or contact the store.";
const enabled = import.meta.env.VITE_PUBLIC_HELP === "true" &&
  /^[a-z0-9][a-z0-9-]{0,62}$/.test(slug || "") && location.pathname === "/" + route + "/" + slug;

async function guest(resource, body, signal) {
  const response = await fetch(api + "/public/" + slug + "/" + resource, {
    method: "POST", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal,
  });
  if (response.status === 401 || response.status === 410) throw new Error("Session expired. Reload for a new chat.");
  if (!response.ok) throw new Error(unavailable);
  return response.json();
}

function PublicChat({ store }) {
  const [rows, setRows] = useState([]);
  async function send(question) {
    const answer = await guest("chat", { session: store.session, question });
    if (!answer.message_id || typeof answer.text !== "string") throw new Error(unavailable);
    return { message_id: answer.message_id, text: answer.text, mode: answer.mode,
      sources: (answer.sources || []).map(({ file, page, excerpt }) => ({ file, page, excerpt })) };
  }
  return <>
    {/^data:image\/(png|jpeg);base64,/.test(store.logo) && <img src={store.logo} width="48" alt="" />}
    <h1 style={{ borderBottom: "4px solid " + (/^#[0-9a-f]{6}$/i.test(store.color) ? store.color : "#0047ab") }}>{store.name}</h1>
    {store.hours && <p>{store.hours}</p>}
    <p><strong>{store.assistant}</strong> {store.greeting}</p>
    <p className="hint">Public policies only. Keep personal details private. Refreshing clears this chat.</p>
    <Conversation history={{ rows, setRows }} send={send} suggestions={store.suggestions}
      action={() => <a href="/?support=1" target="_blank" rel="noopener noreferrer">Sign in for private support and tickets ↗</a>} />
  </>;
}

export default function Portal() {
  const [store, setStore] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(!widget);
  const toggle = useRef(null);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    guest("sessions", { channel: route }, signal).then(data => {
      if (!data.name || !data.session || data.slug !== slug) throw new Error(unavailable);
      if (!signal.aborted) setStore(data);
    }).catch(() => { if (!signal.aborted) setError(unavailable); });
    return () => controller.abort();
  }, [attempt]);

  function close() {
    setOpen(false);
    toggle.current.focus();
  }
  return <main className="app-shell portal" onKeyDown={event => {
    if (widget && event.key === "Escape") close();
  }}>
    {widget && <button className="button primary" ref={toggle} aria-expanded={open} aria-controls="support"
      onClick={() => setOpen(!open)}>{open ? "Close chat" : "Open chat"}</button>}
    <section id="support" className={open ? "expanded" : "collapsed"} inert={!open}>
      {store ? <PublicChat store={store} /> : error || !enabled ? <>
        <h1>Store unavailable</h1><p role="alert">{unavailable}</p>
        {enabled && <button className="text-button" onClick={() => setAttempt(n => n + 1)}>Retry store</button>}
        <a className="button secondary" href="/?support=1" target="_blank" rel="noopener noreferrer">Member support</a>
      </> : <p role="status">Opening support…</p>}
    </section>
  </main>;
}
