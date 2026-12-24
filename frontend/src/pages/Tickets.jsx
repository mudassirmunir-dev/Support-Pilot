import { listTickets } from "../api/client";
import useRecords from "../api/useRecords";

import Chat from "./Chat";

export function CustomerSupport({ workspaceId }) {
  const tickets = useRecords(listTickets, workspaceId);
  return (
    <>
      <Chat workspaceId={workspaceId} tickets={tickets.rows} onCreated={tickets.refresh} />
      <TicketList {...tickets} />
    </>
  );
}

export default function Tickets({ workspaceId, renderAction }) {
  const tickets = useRecords(listTickets, workspaceId);
  return <TicketList {...tickets} renderAction={renderAction} />;
}

function TicketList({ rows, loading, error, refresh, renderAction }) {
  const open = rows.filter((ticket) => ticket.status === "Open");
  const others = rows.filter((ticket) => ticket.status !== "Open");

  return (
    <section id="tickets" tabIndex={-1} className="panel tickets">
      <div className="queue-heading">
        <h2>{renderAction ? "Support queue" : "My tickets"}</h2>
        <button className="text-button" disabled={loading} onClick={refresh}>Refresh</button>
      </div>
      {!loading && !error && rows.length > 0 && (
        <p className="hint">{open.length} open · {others.length} resolved</p>
      )}
      {loading && <p role="status">Loading tickets...</p>}
      {error && <p role="alert" className="notice error">{error}</p>}
      {!loading && !error && !rows.length && <p>No tickets yet.</p>}
      {!error && [...open, ...others].map((ticket) => (
        <article key={ticket.id}>
          <div className="ticket-meta">
            <span>Ticket #{ticket.id}</span>
            <strong className={ticket.status === "Resolved" ? "badge resolved" : "badge"}>{ticket.status}</strong>
          </div>
          <h3>{ticket.question}</h3>
          {ticket.reply && <p className="ticket-reply"><b>Owner reply</b><span>{ticket.reply}</span></p>}
          {ticket.status === "Open" && (renderAction
            ? renderAction(ticket, refresh)
            : <p>Waiting for the workspace owner to reply.</p>)}
        </article>
      ))}
    </section>
  );
}
