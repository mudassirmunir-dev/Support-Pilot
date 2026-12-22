import { useEffect, useState } from "react";
import { listWorkspaces, createWorkspace } from "../api/client";
import { signOut } from "../api/auth";

function workspaceName(workspace) {
  return workspace.name || workspace.workspace?.name || "Untitled workspace";
}

export default function Dashboard({ session }) {
  const [name, setName] = useState("");
  const [workspaces, setWorkspaces] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    listWorkspaces().then((data) => setWorkspaces(Array.isArray(data) ? data : data.workspaces || [])).catch((nextError) => setError(nextError.message));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);
    try {
      const workspace = await createWorkspace(name.trim());
      setWorkspaces((current) => [...current, workspace.workspace || workspace]);
      setName("");
      setNotice("Workspace created. You can upload its policy when the document area is connected.");
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="app-shell dashboard-shell">
      <header className="nav">
        <span className="brand">SupportPilot</span>
        <div className="account"><span>{session.user.email}</span><button className="text-button" onClick={() => signOut().catch((nextError) => setError(nextError.message))}>Sign out</button></div>
      </header>
      <section className="dashboard-header">
        <p className="eyebrow">Business dashboard</p>
        <h1>Your support workspaces</h1>
        <p className="lead">Start by creating one workspace for each business you support.</p>
      </section>
      <section className="panel" aria-labelledby="create-workspace-heading">
        <h2 id="create-workspace-heading">Create a workspace</h2>
        <form className="inline-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="workspace-name">Workspace name</label>
          <input id="workspace-name" placeholder="e.g. North Store" value={name} onChange={(event) => setName(event.target.value)} minLength="2" maxLength="80" required />
          <button className="button primary" disabled={pending}>{pending ? "Creating…" : "Create workspace"}</button>
        </form>
        {error && <p className="notice error" role="alert">{error}</p>}
        {notice && <p className="notice success" role="status">{notice}</p>}
      </section>
      <section aria-labelledby="workspace-list-heading">
        <h2 id="workspace-list-heading">Your workspaces</h2>
        {workspaces.length ? <ul className="workspace-list">{workspaces.map((workspace, index) => <li key={workspace.id || index}>{workspaceName(workspace)}</li>)}</ul> : <p className="empty-state">No workspaces yet. Create one above to begin.</p>}
      </section>
    </main>
  );
}
