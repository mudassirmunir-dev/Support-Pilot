import { useState } from "react";
import { listMembers, request, ticketEvent, resolveTicket, ticketEventsEnabled } from "../api/client";
import Tickets from "./Tickets";

function ReplyForm({ workspaceId, ticket, refresh }) {
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (!draft.trim() || pending) return;
    setPending(true);
    setError("");
    try {
      await resolveTicket(workspaceId, ticket.id, draft.trim());
      setSent(true);
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  if (sent) return <p role="status">Reply sent. Updating queue...</p>;
  return (
    <form onSubmit={submit}>
      <label>Reply to customer
        <textarea required maxLength={4000} rows={3} value={draft} disabled={pending}
          onChange={(event) => setDraft(event.target.value)} />
      </label>
      <button className="button primary" disabled={pending || !draft.trim()}>
        {pending ? "Sending..." : "Reply and resolve"}
      </button>
      {error && <p role="alert" className="notice error">{error}</p>}
    </form>
  );
}

function CaseDetails({ workspaceId, ticket, userId, refresh }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(userId);
  const [key, setKey] = useState(() => crypto.randomUUID());
  async function load() {
    setError("");
    setBusy(true);
    try {
      const [details, members] = await Promise.all([
        request("/workspaces/" + workspaceId + "/tickets/" + ticket.id), listMembers(workspaceId),
      ]);
      setData({ transcript: details.transcript || [], owners: members.filter(m => m.role === "owner") });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function assign() {
    setError("");
    setBusy(true);
    try {
      await ticketEvent(workspaceId, ticket.id, {
        action: "assigned", assignee: selected, text: "Assigned to a support owner.", request_id: key,
      });
      setKey(crypto.randomUUID());
      refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div className="record">
    <button className="text-button" disabled={busy} onClick={load}>View transcript and assignment</button>
    {error && <p role="alert">{error}</p>}
    {data && <>
      {data.transcript.length ? data.transcript.map((message, i) =>
        <blockquote key={i}><strong>{message.question}</strong><p>{message.text}</p></blockquote>
      ) : <p>No earlier messages.</p>}
      <p>Assigned to {ticket.assignee === userId ? "you" :
        data.owners.find(m => m.id === ticket.assignee)?.email || (ticket.assignee ? "another owner" : "nobody")}</p>
      <label className="filter">Assign to
        <select value={selected} disabled={busy} onChange={e => {
          setSelected(e.target.value); setKey(crypto.randomUUID());
        }}>
          <option value={userId}>Me</option>
          {data.owners.map(m => <option key={m.id} value={m.id}>{m.email}</option>)}
        </select>
      </label>
      <button className="button secondary" disabled={busy || selected === ticket.assignee} onClick={assign}>Assign ticket</button>
    </>}
  </div>;
}

export default function StaffQueue({ workspaceId, userId }) {
  return (
    <Tickets workspaceId={workspaceId} renderAction={(ticket, refresh) => (
      <>
        {ticketEventsEnabled && <CaseDetails workspaceId={workspaceId} ticket={ticket} refresh={refresh} userId={userId} />}
        <ReplyForm workspaceId={workspaceId} ticket={ticket} refresh={refresh} />
      </>
    )} />
  );
}
