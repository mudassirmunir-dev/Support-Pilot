import { useState } from "react";
import { changeRole, listMembers, memberAction } from "../api/client";
import useRecords from "../api/useRecords";

export default function Members({ workspaceId }) {
  const { rows, error, loading, refresh } = useRecords(listMembers, workspaceId);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");

  async function run(action, row) {
    if (busy) return;
    if (["remove", "revoke", "owner", "customer"].includes(action) && !window.confirm("Confirm " + action + " for " + row.email + "?")) return;
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      if (["owner","customer"].includes(action)) await changeRole(workspaceId, row.id, action);
      else await memberAction(workspaceId, row.id, action);
      setNotice("Access updated.");
      refresh();
    } catch (err) { setFailure(err.message); }
    finally { setBusy(false); }
  }

  return <section className="panel" id="members" tabIndex={-1}>
    <h2>Customers</h2>
    <p className="hint">Manage existing workspace access. Visitors can use your published help link without an account.</p>
    {notice && <p role="status">{notice}</p>}
    {failure && <p className="notice error" role="alert">{failure}</p>}
    {loading ? <p role="status">Loading customers…</p> : error ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p>
      : !rows.length ? <p>No customers with workspace access.</p> : rows.map(row => (
        <article className="record" key={row.id}>
          <strong>{row.email}</strong> · {row.status} {row.role}
          {row.status === "active" && <button className="text-button" disabled={busy}
            onClick={() => run(row.role === "owner" ? "customer" : "owner", row)}>
            {row.role === "owner" ? "Make customer" : "Grant full owner access"}
          </button>}
          <div className="actions">
            {(row.status === "active" ? ["remove"] : ["revoke"]).map(action =>
              <button className="text-button" key={action} disabled={busy} onClick={() => run(action, row)}>
                {action[0].toUpperCase() + action.slice(1)}
              </button>)}
          </div>
        </article>
      ))}
  </section>;
}
