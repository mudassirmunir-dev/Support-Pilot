import Brand from "./Brand";

export default function SessionGate({ title, description, children, footer }) {
  return (
    <main className="app-shell auth-shell">
      <section className="auth-card" aria-labelledby="auth-title">
        <a href="./" aria-label="SupportPilot home"><Brand /></a>
        <h1 tabIndex={-1} id="auth-title">{title}</h1>
        <p className="intro">{description ?? (title === "Welcome back" ? "Sign in to access your workspaces." : "Create an account to set up your first workspace.")}</p>
        {children}
        <div className="auth-footer">{footer}</div>
      </section>
    </main>
  );
}
