import Reports from "./Reports";
import Members from "./Members";
import Brand, { Icon } from "../components/Brand";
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

  const [route, setRoute] = useState(() => location.hash.slice(1));
  useEffect(() => {
    const sync = () => setRoute(location.hash.slice(1));
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function select(store) {
    setRoute("");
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

  const pages = owner ? [
    ...(reportsEnabled ? [["reports","Overview"]] : []),
    ["policies","Policy documents"], ["setup","Assistant setup"], ["tickets","Support queue"],
    ...(membersEnabled ? [["members","Customers"]] : []),
    ...(reportsEnabled ? [["billing","Reports & billing"]] : [])
  ] : [["chat","Policy chat"], ["tickets","My tickets"]];
  const [active, label] = pages.find(([id])=>id === route) || pages[0];
  useEffect(() => {
    if (!selected) return;
    document.title = label + " · " + selected.name + " | SupportPilot";
    document.querySelector(".workspace h1")?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }, [selected, label]);

  const customerOnly = !workspaces.some(w => w.role === "owner") &&
    (customer || workspaces.some(w => w.role === "customer"));

  return (
    <main className="app-shell dashboard-shell">
      <header className="nav">
        <a className="home-link" href="/home" aria-label="SupportPilot home"><Brand /></a>
        <nav className="desk-nav" aria-label="Account navigation">
          <button aria-current={!selected ? "page" : undefined} onClick={()=>select(null)}>Dashboard</button>
          {selected && <a aria-current="page" href={owner && reportsEnabled ? "#reports" : owner ? "#policies" : "#chat"}>Workspace</a>}
          <a href="/faq">Help</a>
        </nav>
        <div className="account"><span className="user-disc" title={session.user.email}>{session.user.email?.slice(0,1).toUpperCase() || "U"}</span><button className="text-button" onClick={onProfile}>Profile</button><button className="text-button" onClick={() => signOut().catch((nextError) => setError(nextError.message))}>Sign out</button></div>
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
            {pages.map(([id,title])=><a href={"#"+id} key={id} aria-current={active===id ? "page" : undefined}>{title}</a>)}
          </nav>
          <div className={"tool-page tool-"+active} key={active}>
            {owner && <>
              {(active === "reports" || active === "billing") &&
                <Reports workspaceId={selected.id} billingPage={active === "billing"}/>}
              {(active === "policies" || active === "setup") &&
                <Documents workspaceId={selected.id} business={selected.name} setup={active === "setup"}/>}
              {active === "tickets" && <StaffQueue workspaceId={selected.id} userId={session.user.id}/>}
              {active === "members" && <Members workspaceId={selected.id}/>}
            </>}
            {selected.role === "customer" && <CustomerSupport workspaceId={selected.id} showTickets={active==="tickets"}/>}
          </div>
        </section>
      ) : (
        <>
          <section className="dashboard-header hub-heading">
            <p className="eyebrow">Dashboard</p>
            <h1 tabIndex={-1}>Your support workspaces</h1>
            <p className="lead">Open a workspace to get support or manage your business policies.</p>
          </section>
          {reportsEnabled && new URLSearchParams(location.search).has("admin") && !selected && <Reports />}
          {!customerOnly && !loading && <section className="panel new-business" aria-labelledby="create-workspace-heading">
            <h2 id="create-workspace-heading">Create a workspace</h2>
            <form className="inline-form" onSubmit={submit}>
              <label className="sr-only" htmlFor="workspace-name">Workspace name</label>
              <input id="workspace-name" placeholder="e.g. North Store" value={name} onChange={(event) => setName(event.target.value)} minLength="2" maxLength="80" required />
              <button className="button primary" disabled={pending || loading || !!loadError}>{pending ? "Creating…" : "Create workspace"}</button>
            </form>
            {notice && <p className="notice success" role="status">{notice}</p>}
          </section>}
          <section className="business-grid" aria-labelledby="workspace-list-heading">
            <h2 id="workspace-list-heading">Your workspaces</h2>
            {loadError ? (
              <div className="notice error" role="alert">
                {loadError} <button className="text-button" onClick={() => setRevision((n) => n + 1)}>Retry workspaces</button>
              </div>
            ) : loading ? <p role="status">Loading workspaces...</p> : workspaces.length ? <ul className="workspace-list">{workspaces.map((workspace, index) => (
              <li key={workspace.id || index}>
                <button className="workspace-open" onClick={() => select(workspace)}>
                  <Icon name={workspace.role === "owner" ? "plane" : "chat"}/><strong>{workspaceName(workspace)}</strong><span className="badge">{workspace.role}</span><span>Open workspace &rarr;</span>
                </button>
              </li>
            ))}</ul> : <p className="empty-state">{customerOnly ? "Use your store’s public help link to ask a question." : "No workspaces yet. Create one above to begin."}</p>}
          </section>
        </>
      )}
      <footer className="desk-end"><Brand/><a href="/contact">Contact support</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer>
    </main>
  );
}
