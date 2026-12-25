import { useState } from "react";
import * as auth from "../api/auth";
import SessionGate from "../components/SessionGate";

export default function Register({ onNavigate, customer }) {
  const [business, setBusiness] = useState('');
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
      const { session } = await auth.signUp({ email, password, business: customer ? undefined : business.trim() });
      if (!session) setNotice("Check your email to confirm your account, then return here to sign in.");
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setPending(false);
    }
  }

  return <SessionGate title="Create your account" description={customer ? "Use the email your store invited. After signup, accept the invitation to join the store." : undefined} footer={<>Already registered? <button className="link-button" onClick={() => onNavigate("login")}>Sign in</button></>}>
    <form onSubmit={submit} className="form">
      {!customer && <label>Business name<input required maxLength={100} pattern=".*\S.*" value={business} onChange={event => setBusiness(event.target.value)} /></label>}
      <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Password<span className="hint">Use at least 8 characters.</span><input type="password" autoComplete="new-password" minLength="8" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <p className="notice error" role="alert">{error}</p>}
      {notice && <p className="notice success" role="status">{notice}</p>}
      {notice && <button type="button" className="text-button" onClick={async () => {
        try { await auth.resend(email); setNotice("Confirmation sent. Check your inbox."); }
        catch (err) { setError(err.message); }
      }}>Resend confirmation</button>}
      <p className="hint">Review our <a href="/terms" target="_blank" rel="noopener">Terms</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a> before signing up.</p>
      <button className="button primary" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>
  </SessionGate>;
}
