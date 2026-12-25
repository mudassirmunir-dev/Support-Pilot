import Reports from "./Reports";
import Members from "./Members";
import Brand from "../components/Brand";
import Documents from "./Documents";
import { CustomerSupport } from "./Tickets";
import StaffQueue from "./StaffQueue";
import { useEffect, useState } from "react";
import { listWorkspaces, createWorkspace, membersEnabled, reportsEnabled } from "../api/client";
import { signOut } from "../api/auth";

function workspaceName(workspace) {
  return workspace.name || workspace.workspace?.name || "Untitled workspace";
}

export default function Dashboard({ session, customer, onProfile }) {
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState("");
  const [workspaces, setWorkspaces] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);

  function select(store) {
    history.replaceState(null, "", store ? "/?workspace=" + encodeURIComponent(store.id) : "/");
    setSelected(store);
    setError("");
  }

  useEffect(() => {
    function denied({ detail }) {
      if (detail.user !== session.user.id || detail.status !== 403 || !selected ||
          !detail.path.startsWith("/workspaces/" + encodeURIComponent(selected.id) + "/")) return;
      select(null);
      setWorkspaces([]);
      setError("Access to that workspace changed. Choose another workspace.");
      setRevision(n => n + 1);
    }
    let active = true;
    async function checkMembership() {
      if (!selected) return;
      try {
        const data = await listWorkspaces();
        if (!active) return;
        const stores = Array.isArray(data) ? data : data.workspaces || [];
        setWorkspaces(stores);
        if (!stores.some(w => w.id === selected.id && w.role === selected.role)) {
          select(null);
          setError("Your access changed. Choose another workspace.");
        }
      } catch (err) {
        if (active) setError(err.message);
      }
    }
    window.addEventListener("access-denied", denied);
    window.addEventListener("focus", checkMembership);
    return () => {
      active = false;
      window.removeEventListener("access-denied", denied);
      window.removeEventListener("focus", checkMembership);
    };
  }, [selected, session.user.id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    listWorkspaces()
      .then((data) => {
        if (!active) return;
        const stores = Array.isArray(data) ? data : data.workspaces || [];
        setWorkspaces(stores);
        const id = new URLSearchParams(location.search).get("workspace");
        const store = stores.find(row => row.id === id);
        if (store) setSelected(store);
        else if (id) {
          history.replaceState(null, "", "/");
          setError("Workspace unavailable for this account.");
        }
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

  useEffect(() => {
    document.querySelector(".dashboard-shell h1")?.focus();
  }, [selected]);

  const owner = selected?.role === "owner";

  const customerOnly = !workspaces.some(w => w.role === "owner") &&
    (customer || workspaces.some(w => w.role === "customer"));

  return (
    <main className="app-shell dashboard-shell">
      <header className="nav">
        <a className="home-link" href="/home" aria-label="SupportPilot home"><Brand /></a>
        <div className="account"><span>{session.user.email}</span><button className="text-button" onClick={onProfile}>Profile</button><button className="text-button" onClick={() => signOut().catch((nextError) => setError(nextError.message))}>Sign out</button></div>
      </header>
      {error && <p className="notice error" role="alert">{error}</p>}
      {selected ? (
        <section className="workspace" key={selected.id}>
          <button className="text-button" onClick={() => select(null)}>Back to workspaces</button>
          <div className="workspace-heading">
            <h1 tabIndex={-1}>{selected.name}</h1>
            <span className="badge">{owner ? "Owner" : "Customer"}</span>
          </div>
          <nav className="jump" aria-label="Workspace sections">
            <a href={owner ? "#policies" : "#chat"}>{owner ? "Policy documents" : "Policy chat"}</a>
            {!owner && <a href="#history">Chat history</a>}
            {owner && membersEnabled && <a href="#members">Customers</a>}
            {owner && <a href="#setup">Assistant setup</a>}
            {owner && reportsEnabled && <a href="#reports">Reports & billing</a>}
            <a href="#tickets">{owner ? "Support queue" : "My tickets"}</a>
          </nav>
          <div className="workspace-tools">
            {selected.role === "owner" && (
              <>
                {reportsEnabled && <Reports workspaceId={selected.id} />}
                <Documents workspaceId={selected.id} business={selected.name} />
                <StaffQueue workspaceId={selected.id} userId={session.user.id} />
                {membersEnabled && <Members workspaceId={selected.id} />}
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
            <p className="eyebrow">Dashboard</p>
            <h1 tabIndex={-1}>Your support workspaces</h1>
            <p className="lead">Open a workspace to get support or manage your business policies.</p>
          </section>
          {reportsEnabled && new URLSearchParams(location.search).has("admin") && !selected && <Reports />}
          {!customerOnly && !loading && <section className="panel" aria-labelledby="create-workspace-heading">
            <h2 id="create-workspace-heading">Create a workspace</h2>
            <form className="inline-form" onSubmit={submit}>
              <label className="sr-only" htmlFor="workspace-name">Workspace name</label>
              <input id="workspace-name" placeholder="e.g. North Store" value={name} onChange={(event) => setName(event.target.value)} minLength="2" maxLength="80" required />
              <button className="button primary" disabled={pending || loading || !!loadError}>{pending ? "Creating…" : "Create workspace"}</button>
            </form>
            {notice && <p className="notice success" role="status">{notice}</p>}
          </section>}
          <section aria-labelledby="workspace-list-heading">
            <h2 id="workspace-list-heading">Your workspaces</h2>
            {loadError ? (
              <div className="notice error" role="alert">
                {loadError} <button className="text-button" onClick={() => setRevision((n) => n + 1)}>Retry workspaces</button>
              </div>
            ) : loading ? <p role="status">Loading workspaces...</p> : workspaces.length ? <ul className="workspace-list">{workspaces.map((workspace, index) => (
              <li key={workspace.id || index}>
                <button className="workspace-open" onClick={() => select(workspace)}>
                  <strong>{workspaceName(workspace)}</strong><span className="badge">{workspace.role}</span><span>Open workspace &rarr;</span>
                </button>
              </li>
            ))}</ul> : <p className="empty-state">{customerOnly ? "Open the invitation emailed by your store to join." : "No workspaces yet. Create one above to begin."}</p>}
          </section>
        </>
      )}
    </main>
  );
}
