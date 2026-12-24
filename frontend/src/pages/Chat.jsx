import { useState } from "react";
import { askQuestion, listMessages } from "../api/client";
import useRecords from "../api/useRecords";
import Citation from "../components/Citation";
import TicketForm from "../components/TicketForm";

export default function Chat({ workspaceId, tickets, onCreated }) {
  const ticketed = new Set(tickets.map((ticket) => ticket.message_id));
  const history = useRecords(listMessages, workspaceId);
  const [search, setSearch] = useState("");
  const matches = history.rows.filter(row =>
    [row.question, row.text, ...(row.sources || []).map(source => source.file)]
      .join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function ask(event) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || pending) return;
    setPending(true);
    setError("");
    try {
      const answer = await askQuestion(workspaceId, question);
      history.setRows((rows) => [...rows, { ...answer, question }]);
      setSearch("");
      setDraft("");
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel" id="chat" tabIndex={-1}>
      <h2>Policy chat</h2>
      {history.loading && <p role="status">Loading your conversation...</p>}
      {history.error && (
        <p role="alert" className="notice error">
          {history.error} <button className="text-button" onClick={history.refresh}>Retry history</button>
        </p>
      )}
      {!history.loading && !history.error && !history.rows.length && <p>Ask a question about this business’s policies.</p>}
      <h3 id="history" tabIndex={-1}>Chat history</h3>
      {history.rows.length > 0 && <input className="search" type="search" aria-label="Search chat history"
        value={search} onChange={event => setSearch(event.target.value)} placeholder="Search questions, answers or files" />}
      {search && !matches.length && <p role="status">No matching conversations.</p>}
      <div role="log" aria-label="Policy conversation">
        {matches.map((message) => (
          <article key={message.message_id ?? message.id}>
            <p className="question">{message.question}</p>
            {message.mode === "excerpt" && <strong className="excerpt-label">Policy excerpt</strong>}
            <p>{message.text || "No supporting policy was found. You can open a ticket for help."}</p>
            {message.sources?.map((source, index) => <Citation key={index} source={source} />)}
            <TicketForm workspaceId={workspaceId} message={message} onCreated={onCreated}
              hasTicket={ticketed.has(message.message_id)} />
          </article>
        ))}
      </div>
      <form className="inline-form composer" onSubmit={ask}>
        <input aria-label="Policy question" placeholder="Ask about a policy" maxLength={500}
          disabled={pending} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button className="button primary" disabled={history.loading || !!history.error || pending || !draft.trim()}>
          {pending ? "Sending..." : "Send"}
        </button>
      </form>
      {error && <p className="notice error" role="alert">{error}</p>}
    </section>
  );
}
