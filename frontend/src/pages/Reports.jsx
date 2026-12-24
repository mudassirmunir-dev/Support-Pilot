import { useEffect, useState } from "react";
import { report } from "../api/client";

const owner = {
  conversations: ["Question", "Answer", "Created"],
  customers: ["Customer", "Status", "Joined"],
  team: ["Member", "Role", "Status"],
  integrations: ["Integration", "Status"],
  usage: ["Date", "Requests", "Tokens", "Escalations"],
  billing: ["Plan", "Status", "Limit", "Renews"],
};
const platform = {
  businesses: ["Business", "Status", "Created"],
  users: ["User", "Role", "Status"],
  subscriptions: ["Business", "Plan", "Status"],
  usage: ["Business", "Requests", "Tokens"],
  health: ["Service", "Status", "Checked"],
  audit: ["Time", "Actor", "Action"],
};

// Render only the fields agreed for this view. Never infer privileges from user metadata.
export default function Reports({ workspaceId }) {
  const views = workspaceId ? owner : platform;
  const [view, setView] = useState(Object.keys(views)[0]);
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
    report(workspaceId, view, signal).then(data => {
      if (signal.aborted) return;
      if (!Array.isArray(data)) throw new Error("Report unavailable.");
      setResult(data);
    }).catch(err => {
      if (signal.aborted) return;
      if (err.status === 403) setDenied(true);
      else setError(err.message);
    });
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [workspaceId, view, revision]);
  if (denied) return <p role="alert">Report access has changed.</p>;
  return <section className="panel reports">
    <h2>{workspaceId ? "Business reports" : "Platform administration"}</h2>
    <label>View
      <select value={view} onChange={e => {
        setResult(null);
        setError("");
        setView(e.target.value);
      }}>
        {Object.keys(views).map(name => <option value={name} key={name}>
          {name === "billing" ? "Plan and billing" : name[0].toUpperCase() + name.slice(1)}
        </option>)}
      </select>
    </label>
    <button className="text-button" onClick={() => {
      setError("");
      setResult(null);
      setRevision(n => n + 1);
    }}>Refresh report</button>
    {error ? <p role="alert">{error}</p> : !result ? <p role="status">Loading report…</p> :
      !result.length ? <p>No records available.</p> : result.map((row, index) =>
        <dl className="record" key={index}>
          {views[view].map(field => {
            const value = row?.[field.toLowerCase()];
            return <div key={field}><dt>{field}</dt><dd>
              {["string", "number"].includes(typeof value) ? value : "Unavailable"}
            </dd></div>;
          })}
        </dl>)}
  </section>;
}
