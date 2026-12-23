import { useState } from "react";
import { mockReply, sampleFor } from "../api/mock";
import Citation from "../components/Citation";

export default function Chat({ workspaceName }) {
  const sample = sampleFor(workspaceName);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);

  function ask(question) {
    const text = question.trim();
    if (!text) return;
    setMessages((current) => [...current, { question: text, reply: mockReply(text, sample) }]);
    setDraft("");
  }

  return (
    <section className="panel">
      <h2>Policy chat <span className="demo">Demo</span></h2>
      <p>Mock replies use the {sample} Store sample policy only. Uploaded files are excluded.</p>
      {!messages.length && (
        <div className="suggestions">
          {["Can I return an item?", "When will my order ship?"].map((question) => (
            <button key={question} className="button secondary" onClick={() => ask(question)}>{question}</button>
          ))}
        </div>
      )}
      <div role="log" aria-label="Policy conversation">
        {messages.map(({ question, reply }, index) => (
          <article key={index}>
            <p className="question">{question}</p>
            <p>{reply.text}</p>
            {reply.sources.map((source) => <Citation key={source.page} source={source} />)}
          </article>
        ))}
      </div>
      <form className="inline-form" onSubmit={(event) => { event.preventDefault(); ask(draft); }}>
        <input aria-label="Policy question" placeholder="Ask about the sample policy" maxLength={500}
          value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button className="button primary" disabled={!draft.trim()}>Send</button>
      </form>
    </section>
  );
}
