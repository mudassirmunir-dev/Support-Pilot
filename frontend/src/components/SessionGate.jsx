export default function SessionGate({ title, children, footer }) {
  return (
    <main className="app-shell auth-shell">
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">SupportPilot</p>
        <h1 id="auth-title">{title}</h1>
        {children}
        <div className="auth-footer">{footer}</div>
      </section>
    </main>
  );
}
