import { useState } from "react";
import { ticketEvent, ticketEventsEnabled, listTickets } from "../api/client";
import useRecords from "../api/useRecords";

import Chat from "./Chat";

export function CustomerSupport({ workspaceId, showTickets }) {
  const tickets = useRecords(listTickets, workspaceId);
  return showTickets ? <TicketList workspaceId={workspaceId} {...tickets} /> :
    <Chat workspaceId={workspaceId} tickets={tickets.rows} onCreated={tickets.refresh} />;
}

export default function Tickets({ workspaceId, renderAction }) {
  const tickets = useRecords(listTickets, workspaceId);
  return <TicketList workspaceId={workspaceId} {...tickets} renderAction={renderAction} />;
}

function TicketList({ workspaceId, rows, loading, error, refresh, renderAction }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const visible = rows.filter(ticket => {
    const timestamp = Date.parse(ticket.created_at);
    const day = Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10);
    return (!date || day === date) && [ticket.question, ticket.id, ticket.reply]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const open = visible.filter((ticket) => ticket.status === "Open");
  const others = visible.filter((ticket) => ticket.status !== "Open");

  return (
    <section id="tickets" tabIndex={-1} className="panel tickets">
      <div className="queue-heading">
        <h2>{renderAction ? "Support queue" : "My tickets"}</h2>
        <button className="text-button" disabled={loading} onClick={refresh}>Refresh</button>
      </div>
      {!loading && !error && rows.length > 0 && (
        <p className="hint">{open.length} open · {others.length} resolved</p>
      )}
      {rows.length > 0 && !error && <>
        <label>Find a ticket<input type="search" placeholder="Reference, question or reply"
          value={query} onChange={e => setQuery(e.target.value)} /></label>
        {renderAction && <details className="record">
          <summary>Ticket analytics</summary>
          <label>Opened on (UTC)<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
          {visible.length > 0 && <div className="analysis">
            <strong>{Math.round(100 * others.length / visible.length)}% resolved</strong>
            <div aria-hidden="true"><span style={{width: 100 * others.length / visible.length + "%"}} /></div>
            <p>{others.length} resolved out of {visible.length} matching {visible.length === 1 ? "ticket" : "tickets"} across all statuses.</p>
          </div>}
        </details>}
        {(date || query) && <button className="text-button" onClick={() => { setDate(""); setQuery(""); }}>Clear search and date</button>}
      </>}
      <label className="filter">Ticket status
        <select value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="All">All tickets</option><option value="Open">Open tickets</option><option value="Resolved">Resolved tickets</option>
        </select>
      </label>
      {loading && <p role="status">Loading tickets...</p>}
      {error && <p role="alert" className="notice error">{error}</p>}
      {!loading && !error && !rows.length && <p>No tickets yet.</p>}
      {!loading && !error && rows.length > 0 && !visible.length && <p role="status">No matching tickets.</p>}
      {!loading && !error && visible.length > 0 && filter !== "All" && !visible.some(t => t.status === filter) &&
        <p role="status">No {filter.toLowerCase()} tickets.</p>}
      {!error && [...open, ...others].filter(t => filter === "All" || t.status === filter).map((ticket) => (
        <article key={ticket.id}>
          <div className="ticket-meta">
            <span>Ticket #{ticket.id}</span>
            <strong className={ticket.status === "Resolved" ? "badge resolved" : "badge"}>{ticket.status}</strong>
          </div>
          <h3>{ticket.question}</h3>
          {ticket.created_at && <time className="hint" dateTime={ticket.created_at}>Opened {new Date(ticket.created_at).toLocaleString()}</time>}
          {ticket.events?.map(event => (
            <p key={event.id} className="ticket-reply">
              <b>{event.author_role} · {event.action} · {new Date(event.created_at).toLocaleString()}</b>
              <span>{event.text}</span>
            </p>
          ))}
          {!ticket.events?.length && ticket.reply && <p className="ticket-reply"><b>Owner reply</b><span>{ticket.reply}</span></p>}
          {ticketEventsEnabled && <FollowUp workspaceId={workspaceId} ticket={ticket} owner={!!renderAction}
            onChange={() => { setFilter("All"); refresh(); }} />}
          {ticket.status === "Open" && (renderAction
            ? renderAction(ticket, refresh)
            : <p>Waiting for the workspace owner to reply.</p>)}
        </article>
      ))}
    </section>
  );
}

function FollowUp({ workspaceId, ticket, owner, onChange }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const reopen = ticket.status === "Resolved";
  async function send(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await ticketEvent(workspaceId, ticket.id, {
        action: reopen ? "reopen" : owner ? "reply" : "follow_up",
        text: text.trim(), request_id: key,
      });
      setKey(crypto.randomUUID());
      setText("");
      onChange();
    } catch (err) { setError(err.message); }
    finally { setPending(false); }
  }
  return <details className="record">
    <summary>{reopen ? "Reopen ticket" : owner ? "Reply without closing" : "Add follow-up"}</summary>
    <form onSubmit={send}>
      <label>Message<textarea maxLength={4000} value={text} disabled={pending} onChange={event => {
        setText(event.target.value);
        if (error) { setKey(crypto.randomUUID()); setError(""); }
      }} /></label>
      <button className="button secondary" disabled={!text.trim() || pending}>{reopen ? "Send and reopen" : "Send message"}</button>
      {error && <p role="alert" className="notice error">{error}</p>}
    </form>
  </details>;
}
