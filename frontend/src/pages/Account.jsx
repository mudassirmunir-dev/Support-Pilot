import { useState } from "react";
import * as auth from "../api/auth";
import SessionGate from "../components/SessionGate";

export default function Account({ page, session, onNavigate }) {
  const profile = page === "profile";
  const reset = page === "reset";
  const [value, setValue] = useState(profile ? session.user.user_metadata?.display_name || "" : "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    setNotice("");
    try {
      if (profile) {
        await auth.updateAccount({ data: { display_name: value.trim() } });
        setNotice("Profile saved.");
      } else if (reset) {
        await auth.updateAccount({ password: value });
        setValue("");
        setNotice("Password updated. You can return to your workspaces.");
      } else {
        await auth.recover(value.trim());
        setNotice("If an account exists, check your email for a password reset link.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <SessionGate title={profile ? "Your profile" : reset ? "Choose a password" : "Reset your password"}
      description={profile ? session.user.email : reset ? "Enter at least 8 characters." : "Enter the email you used to sign up."}
      footer={<button className="text-button" onClick={() => onNavigate(session ? "dashboard" : "login")}>
        {session ? "Back to workspaces" : "Back to sign in"}</button>}>
      <form className="form" onSubmit={submit}>
        <label>{profile ? "Display name" : reset ? "New password" : "Email"}
          <input type={profile ? "text" : reset ? "password" : "email"} required
            autoComplete={profile ? "name" : reset ? "new-password" : "email"}
            minLength={reset ? 8 : 1} maxLength={profile ? 80 : 254}
            value={value} onChange={(event) => setValue(event.target.value)} />
        </label>
        {error && <p role="alert" className="notice error">{error}</p>}
        {notice && <p role="status" className="notice success">{notice}</p>}
        <button disabled={pending || !value.trim()} className="button primary">
          {pending ? "Saving…" : profile ? "Save profile" : reset ? "Update password" : "Send reset link"}
        </button>
      </form>
    </SessionGate>
  );
}
