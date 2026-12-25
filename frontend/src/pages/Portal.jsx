import { useEffect, useRef, useState } from "react";
import { Icon } from "../components/Brand";

import sources from "../pilot-sources.json";
import { publicPost } from "../api/public";
import AssistantGreeting from "../components/AssistantGreeting";
import Conversation from "../components/Conversation";

const [, route, slug] = location.pathname.split("/");
const firstParty = slug === (import.meta.env.VITE_PILOT_SLUG || "supportpilot");
const widget = route === "widget";
const embedded = window.parent !== window;
const host = new URLSearchParams("origin=" + location.hash.slice(1)).get("origin");
const validHost = widget && window.parent === window.top && /^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(host);
const path = "/help/" + encodeURIComponent(slug) + "/";
const unavailable = "This store is unavailable. Check the link or contact the store.";
const enabled = import.meta.env.VITE_PUBLIC_HELP !== "false" &&
  /^[a-z0-9][a-z0-9-]{1,62}$/.test(slug || "") && location.pathname === "/" + route + "/" + slug;

function Contact({ token, message }) {
  const retry = useRef(null);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (message) body.message_id = message;
    else {
      const key = JSON.stringify([body.email, body.question]);
      if (retry.current?.key !== key) retry.current = { key, id: crypto.randomUUID() };
      body.request_id = retry.current.id;
    }
    setPending(true);
    setError("");
    try {
      const data = await publicPost(path + (message ? "tickets" : "contact"), { ...body, token });
      if (!data.reference) throw new Error("Could not verify the ticket.");
      setReference(data.reference);
    } catch (err) { setError(err.message); }
    finally { setPending(false); }
  }
  if (reference) return <p className="notice success" role="status">
    Ticket {reference} created. Check your email for a private tracking link.
  </p>;
  return <details className="record" open={!message && location.hash === "#contact"}>
    <summary>{message ? "Open a ticket" : "Contact support"}</summary>
    <form className="form" onSubmit={submit}>
      {message ? <p>Send this question to the store for review.</p> :
        <label>Message<textarea required name="question" maxLength={500} /></label>}
      <label>Email for tracking<input type="email" required name="email" autoComplete="email" /></label>
      <button className="button primary" disabled={pending}>{pending ? "Sending…" : "Confirm ticket"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  </details>;
}

function PublicChat({ store }) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [rows, setRows] = useState([]);
  async function send(question, request_id) {
    const answer = await publicPost(path + "chat", { token: store.token, question, request_id });
    if (!answer.message_id || typeof answer.text !== "string") throw new Error(unavailable);
    return { message_id: answer.message_id, text: answer.ticket_reference
      ? "I couldn’t verify that from the published policies. I opened a ticket for the team. Save this reference: " + answer.ticket_reference
      : answer.mode === "escalate" ? "I couldn’t verify that from the published policies. Please contact the business directly." : answer.text, mode: answer.mode,
      sources: (answer.sources || []).map(({ page, excerpt }) => {
        const key = firstParty && store.official && page === 1 && Object.hasOwn(sources, excerpt) && sources[excerpt];
        return { page, excerpt, href: key ? "/pilot/SupportPilot-" + key + ".pdf#page=1" : null };
      }) };
  }
  return <>
    <header className="store-identity">
      {!logoFailed && store.logo?.startsWith("https://") ? <img onError={()=>setLogoFailed(true)} src={store.logo} width="42" referrerPolicy="no-referrer" alt="" /> :
        <span style={{background: /^#[0-9a-f]{6}$/i.test(store.theme) ? store.theme : "#243856"}}><Icon name="chat"/></span>}
      <div><h1>{store.name}</h1>
        <small>{store.official ? "Official SupportPilot support" : "Customer support"}</small></div>
    </header>
    {!rows.length && <div className="welcome">
      <div className="pilot-orb" aria-hidden="true"><Icon name="plane"/></div>
      <h2>How can I help?</h2>
      <AssistantGreeting settings={store} />
    </div>}
    <Conversation guest history={{ rows, setRows }} send={send} suggestions={store.suggestions ||
      (store.official ? ["How many questions can I ask on Free?", "How do I publish a policy?"] : undefined)}
      action={message => store.escalation && <Contact token={store.token} message={message.message_id} />} />
    <p className="session-note">Unanswered questions may go to the team. Keep personal details private. Refreshing clears this chat.</p>
    {store.escalation && <footer className="chat-foot"><Contact token={store.token} /></footer>}
  </>;
}

export default function Portal() {
  const [store, setStore] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(!widget);
  const [started, setStarted] = useState(!embedded);
  const toggle = useRef(null);
  const [connected, setConnected] = useState(!embedded);
  useEffect(() => {
    if (!embedded || !validHost) return;
    function receive(event) {
      if (event.source !== window.parent || event.origin !== host) return;
      if (event.data === "supportpilot:init") setConnected(true);
      if (event.data === "supportpilot:launch" && host === location.origin) {
        setOpen(true);
        requestAnimationFrame(() => toggle.current?.focus());
      }
    }
    window.addEventListener("message", receive);
    window.parent.postMessage("supportpilot:ready", host);
    return () => window.removeEventListener("message", receive);
  }, []);
  useEffect(() => {
    if (open) {
      setStarted(true);
      if (embedded) toggle.current?.focus();
    }
    if (embedded && connected) window.parent.postMessage(open ? "supportpilot:open" : "supportpilot:close", host);
  }, [open, connected]);
  useEffect(() => {
    if (!enabled || !connected || !started || store) return;
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    publicPost(path + "sessions" + (embedded ? "?parent_origin=" + encodeURIComponent(host) : ""), {}, signal).then(data => {
      if (!data.name || !data.token || (slug === "supportpilot" && data.official !== true)) throw new Error(unavailable);
      if (!signal.aborted) setStore(data);
    }).catch(() => { if (!signal.aborted) setError(unavailable); });
    return () => controller.abort();
  }, [attempt, connected, started, store]);
  if (!connected) return null;

  function close() {
    setOpen(false);
    toggle.current?.focus();
  }
  return <main className={"app-shell portal" + (embedded ? " embedded" : "")} style={embedded ? { padding: 10, minHeight: 0 } : undefined} onKeyDown={event => {
    if (widget && event.key === "Escape") close();
  }}>
    {widget && <button className="button primary" aria-label={open ? "Close chat" : "Open chat"} ref={toggle} aria-expanded={open} aria-controls="support"
      onClick={() => setOpen(!open)}>{open ? "×" : "Open chat"}</button>}
    <section id="support" className={open ? "expanded" : "collapsed"} inert={!open}>
      {store ? <PublicChat store={store} /> : error || !enabled ? <div className="chat-error">
        <h1>{firstParty ? "Pilot is unavailable" : "Store unavailable"}</h1><p role="alert">{unavailable}</p>
        {enabled && <button className="text-button" onClick={() => setAttempt(n => n + 1)}>Retry store</button>}
        {firstParty && <a href="/contact" target="_blank" rel="noopener noreferrer">Other contact options</a>}
        {slug === "supportpilot" && <p><a href="https://github.com/mudassirmunir-dev/Support-Pilot/issues/new" target="_blank" rel="noopener noreferrer">Report a public issue</a> without private details.</p>}

      </div> : <p role="status">Opening support…</p>}
    </section>
  </main>;
}
