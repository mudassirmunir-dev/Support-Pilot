import Documents from "./Documents";
import { CustomerSupport } from "./Tickets";
import StaffQueue from "./StaffQueue";
import { useEffect, useState } from "react";
import { listWorkspaces, createWorkspace } from "../api/client";
import { signOut } from "../api/auth";

function workspaceName(workspace) {
  return workspace.name || workspace.workspace?.name || "Untitled workspace";
}

export default function Dashboard({ session }) {
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState("");
  const [workspaces, setWorkspaces] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    listWorkspaces()
      .then((data) => {
        if (active) setWorkspaces(Array.isArray(data) ? data : data.workspaces || []);
      })
      .catch((err) => { if (active) setLoadError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);
    try {
      const workspace = await createWorkspace(name.trim());
      setWorkspaces((current) => [...current, workspace.workspace || workspace]);
      setName("");
      setNotice("Workspace created. Open it below to upload a policy.");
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
      {error && <p className="notice error" role="alert">{error}</p>}
      {selected ? (
        <section className="workspace" key={selected.id}>
          <button className="text-button" onClick={() => setSelected(null)}>Back to workspaces</button>
          <h1>{selected.name}</h1>
          <div className="workspace-tools">
            {selected.role === "owner" && (
              <>
                <Documents workspaceId={selected.id} />
                <StaffQueue workspaceId={selected.id} />
              </>
            )}
            {selected.role === "customer" && (
              <CustomerSupport workspaceId={selected.id} />
            )}
          </div>
        </section>
      ) : (
        <>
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
              <button className="button primary" disabled={pending || loading || !!loadError}>{pending ? "Creating…" : "Create workspace"}</button>
            </form>
            {notice && <p className="notice success" role="status">{notice}</p>}
          </section>
          <section aria-labelledby="workspace-list-heading">
            <h2 id="workspace-list-heading">Your workspaces</h2>
            {loadError ? (
              <div className="notice error" role="alert">
                {loadError} <button className="text-button" onClick={() => setRevision((n) => n + 1)}>Retry workspaces</button>
              </div>
            ) : loading ? <p role="status">Loading workspaces...</p> : workspaces.length ? <ul className="workspace-list">{workspaces.map((workspace, index) => (
              <li key={workspace.id || index}>
                <button className="workspace-open" onClick={() => setSelected(workspace)}>
                  <strong>{workspaceName(workspace)}</strong><span>Open workspace &rarr;</span>
                </button>
              </li>
            ))}</ul> : <p className="empty-state">No workspaces yet. Create one above to begin.</p>}
          </section>
        </>
      )}
    </main>
  );
}
