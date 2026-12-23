import { useState } from "react";
import { resolveTicket } from "../api/client";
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
        <textarea required rows={3} value={draft} disabled={pending}
          onChange={(event) => setDraft(event.target.value)} />
      </label>
      <button className="button primary" disabled={pending || !draft.trim()}>
        {pending ? "Sending..." : "Reply and resolve"}
      </button>
      {error && <p role="alert" className="notice error">{error}</p>}
    </form>
  );
}

export default function StaffQueue({ workspaceId }) {
  return (
    <Tickets workspaceId={workspaceId} renderAction={(ticket, refresh) => (
      <ReplyForm workspaceId={workspaceId} ticket={ticket} refresh={refresh} />
    )} />
  );
}
