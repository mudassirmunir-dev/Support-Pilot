import { useState } from "react";
import { signUp } from "../api/auth";
import SessionGate from "../components/SessionGate";

export default function Register({ onNavigate }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);
    try {
      const { session } = await signUp({ email, password });
      if (!session) setNotice("Check your email to confirm your account, then return here to sign in.");
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setPending(false);
    }
  }

  return <SessionGate title="Create your account" footer={<>Already registered? <button className="link-button" onClick={() => onNavigate("login")}>Sign in</button></>}>
    <form onSubmit={submit} className="form">
      <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Password<span className="hint">Use at least 8 characters.</span><input type="password" autoComplete="new-password" minLength="8" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <p className="notice error" role="alert">{error}</p>}
      {notice && <p className="notice success" role="status">{notice}</p>}
      <button className="button primary" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>
  </SessionGate>;
}
