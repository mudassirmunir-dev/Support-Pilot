import { useEffect, useState } from "react";
import { invitation, membersEnabled } from "../api/client";
import { signOut } from "../api/auth";
import SessionGate from "../components/SessionGate";

export default function Access({ session, token, navigate, finish }) {
  const [store, setStore] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!session || !token || !membersEnabled) return;
    let current = true;
    setError("");
    invitation(token, "preview").then(data => {
      if (!data.workspace_name) throw new Error("Invalid invitation.");
      if (current) setStore(data.workspace_name);
    }).catch(err => { if (current) setError(err.message); });
    return () => { current = false; };
  }, [session, token, retry]);

  async function accept() {
    setBusy(true);
    try {
      const result = await invitation(token, "accept");
      if (!result.workspace_id) throw new Error("Unable to confirm membership.");
      finish(result.workspace_id);
    } catch (err) {
      setError(err.message);
      setStore("");
    } finally {
      setBusy(false);
    }
  }
  return <SessionGate title="Customer access"
    description={token ? "Use the email associated with your access link." : "Use your store’s public help link or sign in to an existing account."}
    footer={<button className="text-button" onClick={() => finish(null)}>{session ? "Go to workspaces" : "Back to home"}</button>}>
    {!session ? <div className="button-row">
      <button className="button primary" onClick={() => navigate("login")}>Sign in</button>
      {token && <button className="text-button" onClick={() => navigate("register")}>Create customer account</button>}
    </div> : <>
      <p>Signed in as {session.user.email}</p>
      {!membersEnabled ? <p role="status">Invitations are unavailable on this deployment. Contact the store owner.</p>
        : error ? <div role="alert" className="notice error">{error}
          <p>Check your account or ask for a fresh link if this invitation expired or was revoked.</p>
          <button className="text-button" onClick={() => setRetry(n => n + 1)}>Retry invitation</button></div>
        : !store ? <p role="status">Checking invitation…</p>
        : <div className="form">
            <h2>{store}</h2>
            <button className="button primary" disabled={busy || session.user.email_confirmed_at === null} onClick={accept}>{busy ? "Joining…" : "Accept invitation"}</button>
          </div>}
      {session.user.email_confirmed_at === null && <p role="alert">Verify your email, then reopen this link.</p>}
      <button className="text-button" onClick={() => signOut().catch(err => setError(err.message))}>Switch account</button>
    </>}
  </SessionGate>;
}
