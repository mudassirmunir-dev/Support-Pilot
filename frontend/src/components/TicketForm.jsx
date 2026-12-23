import { useState } from "react";
import { createTicket } from "../api/client";

export default function TicketForm({ workspaceId, message, hasTicket, onCreated }) {
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const messageId = message.message_id ?? message.id;

  async function confirm() {
    setSending(true);
    setError("");
    try {
      await createTicket(workspaceId, messageId);
      setCreated(true);
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (created || hasTicket) return <p className="notice success" role="status">Ticket created. Follow it in My tickets.</p>;
  if (!messageId) return <p>Missing message ID. Reload your history before opening a ticket.</p>;
  if (!confirming) return (
    <button className="text-button" onClick={() => setConfirming(true)}>Open a ticket</button>
  );
  return (
    <div className="confirmation">
      <p>Send this question to the workspace owner?</p>
      <div className="inline-form">
        <button className="button primary" disabled={sending} onClick={confirm}>
          {sending ? "Sending..." : "Confirm ticket"}
        </button>
        <button className="text-button" disabled={sending} onClick={() => setConfirming(false)}>Cancel</button>
      </div>
      {error && <p role="alert" className="notice error">{error}</p>}
    </div>
  );
}
