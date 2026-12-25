import { useEffect, useState } from "react";
import { Icon } from "../components/Brand";
import usePlans from "../api/plans";
import { billing, pauseBusiness, report } from "../api/client";

const owner = {
  "ai-usage": ["monthly_questions", "limit", "requests", "answers", "escalations", "pending", "avg_ms", "tokens", "metered", "provider_calls", "provider_errors", "tickets", "resolved", "resolution_rate"],
  dashboard: ["customers", "messages", "documents", "tickets", "resolved", "resolution_rate", "monthly_questions", "plan"],
  analytics: ["monthly_questions", "tickets", "resolved", "resolution_rate"],
  conversations: ["question", "text", "mode", "created_at"],
  customers: ["email"],
  subscription: ["status", "paid_until", "ending"],
};
const platform = {
  businesses: ["name", "created_at", "suspended"],
  users: ["email", "created_at", "email_confirmed_at"],
  subscriptions: ["workspace_id", "status", "paid_until", "ending"],
  usage: ["month", "name", "workspace_id", "questions"],
  health: ["database", "pending_mail", "failed_mail"],
  audit: ["created_at", "actor", "workspace_id", "action", "target"],
};

function format(field, value) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (field === "resolution_rate") return value == null ? "No tickets" : Math.round(value * 100) + "%";
  return ["string","number"].includes(typeof value) ? value : "Unavailable";
}

const metrics = [
  ["monthly_questions", "Monthly questions", "chart", "ai-usage"],
  ["messages", "Messages", "chat", "conversations"],
  ["customers", "Customers", "book", "customers"],
  ["documents", "Documents", "file", "#policies"],
  ["tickets", "Tickets", "ticket", "#tickets"],
  ["resolved", "Resolved tickets", "check", "analytics"],
];

function DashboardCards({ row, changeView }) {
  const rate = row.resolution_rate;
  return <>
    <div className="summary-board">
      <div className="flight-art">
        <span>{format("plan",row.plan)} plan</span>
        <svg viewBox="0 0 320 208" aria-hidden="true">
          <path d="M-8 177C115 218 146 84 78 120C17 151 133 225 187 95" stroke="white" strokeWidth="2" strokeDasharray="5 6" fill="none"/>
          <g className="origami">
            <path fill="#2742bc" d="M88 91L278 21L144 174L138 117Z"/>
            <path fill="#fff" d="M56 81L278 21L138 117Z"/>
            <path fill="#b5caff" d="M138 117L278 21L157 130L144 174Z"/>
            <path fill="#f5f9ff" d="M157 130L278 21L222 174Z"/>
          </g>
        </svg>
        <div className="rate"><span>Ticket resolution</span><strong>{format("resolution_rate",rate)}</strong>
          {rate != null && <progress aria-label="Ticket resolution" max="1" value={rate}/>}</div>
      </div>
      <div className="metric-grid">
        {metrics.map(([field,label,icon,target])=>{
          const content = <><span><Icon name={icon}/><i aria-hidden="true">↗</i></span>
            <span>{label}</span><strong>{format(field,row[field])}</strong></>;
          return target.startsWith("#") ?
            <a key={field} href={target}>{content}</a> :
            <button key={field} onClick={()=>changeView(target)}>{content}</button>;
        })}
      </div>
    </div>
    <nav className="command-strip" aria-label="Workspace shortcuts">
      <h3>Quick actions</h3>
      <a href="#setup"><Icon name="plane"/> Configure assistant ↗</a>
      <a href="#policies"><Icon name="file"/> Manage policies ↗</a>
      <a href="#tickets"><Icon name="ticket"/> Review tickets ↗</a>
    </nav>
  </>;
}

export default function Reports({ workspaceId, billingPage }) {
  const views = workspaceId ? owner : platform;
  const [view, setView] = useState(billingPage ? "subscription" : workspaceId ? "dashboard" : "businesses");
  const { catalog, error: planError, retry } = usePlans(view === "subscription");
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    function refresh() {
      setError("");
      setResult(null);
      setRevision(n => n + 1);
    }
    window.addEventListener("focus", refresh);
    report(workspaceId, view, signal, offset).then(data => {
      if (signal.aborted) return;
      if (!data || typeof data !== "object") throw new Error("Report unavailable.");
      setResult(Array.isArray(data) ? data : Object.keys(data).length ? [data] : []);
    }).catch(err => {
      if (signal.aborted) return;
      if (err.status === 403) setDenied(true);
      else setError(err.message);
    });
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [workspaceId, view, revision, offset]);
  async function act(row) {
    if (busy) return;
    const action = view === "businesses" ? (row.suspended ? "Resume" : "Pause") :
      row ? "Cancel sandbox subscription at period end" : "Start sandbox checkout";
    if (!window.confirm(action + (row?.name ? " " + row.name : "") + "?")) return;
    setBusy(true);
    try {
      const response = view === "businesses" ? await pauseBusiness(row.id, row.suspended)
        : await billing(workspaceId, row ? "cancel" : "checkout");
      if (response.url) {
        const url = new URL(response.url);
        if (url.origin !== "https://checkout.stripe.com") throw new Error("Checkout unavailable.");
        location.assign(url.href);
      }
      setResult(null);
      setRevision(n => n + 1);
    } catch (err) {
      if (err.status === 403) setDenied(true);
      else setError(err.message);
    } finally { setBusy(false); }
  }
  function changeView(next) {
    setResult(null);
    setError("");
    setOffset(0);
    setView(next);
    document.getElementById("reports")?.focus();
  }
  if (denied) return <p role="alert">Report access has changed.</p>;
  return <section className={"panel reports" + (workspaceId ? " overview" : "")} id="reports" tabIndex={-1}>
    <h2>{workspaceId ? "Business reports" : "Platform administration"}</h2>
    <label>View
      <select value={view} disabled={busy} onChange={e => changeView(e.target.value)}>
        {Object.keys(views).map(name => <option value={name} key={name}>
          {name === "ai-usage" ? "AI usage" : name === "subscription" ? "Plan and billing" : name[0].toUpperCase() + name.slice(1)}
        </option>)}
      </select>
    </label>
    <button className="text-button" onClick={() => {
      setError("");
      setResult(null);
      setRevision(n => n + 1);
    }}>Refresh report</button>
    {view === "ai-usage" && <p className="hint">Current UTC month. Tokens cover metered calls only. Resolution uses tickets linked to these requests.</p>}
    {view === "usage" && <p className="hint">Accepted question attempts per workspace and UTC month. Retries with the same request ID count once.</p>}
    {error ? <p role="alert">{error}</p> : !result ? <p role="status">Loading report…</p> :
      !result.length ? <p>No records available.</p> :
      view === "dashboard" ? <DashboardCards row={result[0]} changeView={changeView}/> : result.map((row, index) =>
        <dl className="record" key={index}>
          {views[view].map(field => {
            return <div key={field}><dt>{field.replaceAll("_", " ")}</dt><dd>
              {format(field, row[field])}
            </dd></div>;
          })}
          {row.limits && <div><dt>Plan limits</dt><dd>{row.limits.documents} documents · {row.limits.monthly_requests} requests per UTC month</dd></div>}
          {view === "businesses" && <div><dt>Guest access</dt><dd>
            <button disabled={busy} className="text-button" onClick={() => act(row)}>
              {row.suspended ? "Resume" : "Pause"} business
            </button>
          </dd></div>}
        </dl>)}
    {view === "subscription" && <p className="hint">Live payments are unavailable.
      {planError && <button className="text-button" onClick={retry}>Retry billing availability</button>}</p>}
    {result && !error && view === "subscription" && catalog?.billing === "sandbox" && import.meta.env.VITE_SANDBOX_BILLING === "true" &&
      <button className="button secondary" disabled={busy || result[0]?.ending} onClick={() => act(result[0])}>
        {result.length ? "Cancel sandbox subscription" : "Sandbox checkout"}
      </button>}
    {result && (offset > 0 || result.length === 100) && <div className="actions">
      <button disabled={!offset} onClick={() => { setResult(null); setOffset(offset - 100); }}>Previous page</button>
      <button disabled={result.length < 100} onClick={() => { setResult(null); setOffset(offset + 100); }}>Next page</button>
    </div>}
  </section>;
}
