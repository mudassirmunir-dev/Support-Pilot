import { useState } from "react";
import { changeRole, invite, listMembers, memberAction } from "../api/client";
import useRecords from "../api/useRecords";

export default function Members({ workspaceId }) {
  const { rows, error, loading, refresh } = useRecords(listMembers, workspaceId);
  const [email, setEmail] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");

  async function run(action, row) {
    if (busy) return;
    if (["remove", "revoke", "owner", "customer"].includes(action) && !window.confirm("Confirm " + action + " for " + row.email + "?")) return;
    setBusy(true);
    setFailure("");
    setNotice("");
    setLink("");
    try {
      const result = ["owner", "customer"].includes(action) ? await changeRole(workspaceId, row.id, action)
        : row ? await memberAction(workspaceId, row.id, action) : await invite(workspaceId, email.trim());
      if (result?.token) setLink(location.origin + "/#invite=" + encodeURIComponent(result.token));
      setEmail("");
      setNotice(row && action !== "resend" ? "Access updated." : "Invitation created. Share the link privately.");
      refresh();
    } catch (err) { setFailure(err.message); }
    finally { setBusy(false); }
  }

  return <section className="panel" id="members" tabIndex={-1}>
    <h2>Customers</h2>
    <form onSubmit={event => { event.preventDefault(); run("invite"); }} className="inline-form">
      <input aria-label="Customer email" placeholder="Customer email" type="email" required value={email} onChange={event => setEmail(event.target.value)} />
      <button disabled={busy} className="button primary">Invite customer</button>
    </form>
    {notice && <p role="status">{notice}</p>}
    {link && <button className="text-button" onClick={async () => {
      try { await navigator.clipboard.writeText(link); setNotice("Link copied. Share only with the invited customer."); }
      catch { setFailure("Clipboard unavailable. Use the emailed invitation."); }
    }}>Copy invitation link</button>}
    {failure && <p className="notice error" role="alert">{failure}</p>}
    {loading ? <p role="status">Loading customers…</p> : error ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p>
      : !rows.length ? <p>Invite your first customer above.</p> : rows.map(row => (
        <article className="record" key={row.id}>
          <strong>{row.email}</strong> · {row.status} {row.role}
          {row.status === "active" && <button className="text-button" disabled={busy}
            onClick={() => run(row.role === "owner" ? "customer" : "owner", row)}>
            {row.role === "owner" ? "Make customer" : "Grant full owner access"}
          </button>}
          <div className="actions">
            {(row.status === "active" ? ["remove"] : ["resend", "revoke"]).map(action =>
              <button className="text-button" key={action} disabled={busy} onClick={() => run(action, row)}>
                {action[0].toUpperCase() + action.slice(1)}
              </button>)}
          </div>
        </article>
      ))}
  </section>;
}
