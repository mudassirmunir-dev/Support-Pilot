export default function Landing({ onNavigate }) {
  return (
    <main className="app-shell landing-shell">
      <nav className="nav" aria-label="Primary navigation">
        <span className="brand">SupportPilot</span>
        <button className="text-button" onClick={() => onNavigate("login")}>Sign in</button>
      </nav>
      <section className="hero">
        <p className="eyebrow">Policy support, with evidence</p>
        <h1>Give customers dependable answers from your own policies.</h1>
        <p className="lead">Create a secure workspace for your business. Customers can ask questions, inspect citations, and escalate anything that needs a human reply.</p>
        <div className="button-row">
          <button className="button primary" onClick={() => onNavigate("register")}>Create your workspace</button>
          <button className="button secondary" onClick={() => onNavigate("login")}>Sign in</button>
        </div>
      </section>
    </main>
  );
}
