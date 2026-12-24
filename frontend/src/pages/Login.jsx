import { useState } from "react";
import { signIn } from "../api/auth";
import SessionGate from "../components/SessionGate";

export default function Login({ onNavigate, expired }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await signIn({ email, password });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setPending(false);
    }
  }

  return <SessionGate title="Welcome back" footer={<>Need an account? <button className="link-button" onClick={() => onNavigate("register")}>Create one</button></>}>
    {expired && <p role="alert" className="notice error">Session expired. Sign in again to continue.</p>}
    <form onSubmit={submit} className="form">
      <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="button primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <button type="button" className="text-button" onClick={() => onNavigate("forgot")}>Forgot password?</button>
    </form>
  </SessionGate>;
}
