import { Icon } from "./Brand";
import { useRef, useState } from "react";
import Citation from "./Citation";

export default function Conversation({ guest = false, history, send, action, suggestions = ["What is the return policy?", "How long does delivery take?"] }) {
  const pendingRequest = useRef(null);
  const input = useRef(null);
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
      if (pendingRequest.current?.question !== question)
        pendingRequest.current = { question, id: crypto.randomUUID() };
      const answer = await send(question, pendingRequest.current.id);
      pendingRequest.current = null;
      history.setRows((rows) => [...rows, { ...answer, question }]);
      setSearch("");
      setDraft("");
      requestAnimationFrame(() => input.current?.closest("section")?.querySelector("[role=log] article:last-child")?.scrollIntoView({block:"nearest"}));
    } catch (err) {
      setError(err.status === 429 ? "Request limit reached. Please try later or contact the store."
        : err.status === 409 ? "Already submitted. Refresh your history before asking again." : err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel" id="chat" tabIndex={-1}>
      <h2 className={guest ? "sr-only" : ""}>Policy chat</h2>
      {history.loading && <p role="status">Loading your conversation...</p>}
      {history.error && (
        <p role="alert" className="notice error">
          {history.error} <button className="text-button" onClick={history.refresh}>Retry history</button>
        </p>
      )}
      {!guest && !history.loading && !history.error && !history.rows.length && <p>Ask a question about this business’s policies.</p>}
      {!guest && <h3 id="history" tabIndex={-1}>Chat history</h3>}
      {!guest && history.rows.length > 0 && <input className="search" type="search" aria-label="Search chat history"
        value={search} onChange={event => setSearch(event.target.value)} placeholder="Search questions, answers or files" />}
      {search && !matches.length && <p role="status">No matching conversations.</p>}
      <div role="log" aria-label="Policy conversation">
        {matches.map((message) => (
          <article key={message.message_id ?? message.id}>
            <p className="question">{message.question}</p>
            {message.mode === "excerpt" && <strong className="excerpt-label">Policy excerpt</strong>}
            <p className="assistant-reply">{message.text || "No supporting policy was found. You can open a ticket for help."}</p>
            {message.sources?.map((source, index) => <Citation key={index} source={source} />)}
            {action(message)}
          </article>
        ))}
      </div>
      {!history.loading && !history.error && !history.rows.length && !draft && <div className="suggestions">
        {suggestions.map(text => <button key={text} className="text-button" onClick={() => {
          setDraft(text); input.current.focus();
        }}>{text}</button>)}
      </div>}
      {pending && <p className="thinking" role="status">Looking up your question…</p>}
      <form className="inline-form composer" onSubmit={ask}>
        <input ref={input} enterKeyHint="send" aria-label="Policy question" placeholder={guest ? "Ask a question…" : "Ask about a policy"} maxLength={500}
          readOnly={pending} value={draft} onChange={event => { setDraft(event.target.value); setError(""); }} />
        <button className="button primary" disabled={history.loading || !!history.error || pending || !draft.trim()}>
          {guest && <Icon name="arrow"/>}<span className={guest ? "sr-only" : ""}>{pending ? "Sending..." : "Send"}</span>
        </button>
      </form>
      {error && <p className="notice error" role="alert">{error} <button className="text-button" onClick={ask}>Retry question</button></p>}
    </section>
  );
}
