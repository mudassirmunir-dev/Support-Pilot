import { useEffect, useState } from "react";
import AssistantGreeting from "../components/AssistantGreeting";
import { assistant } from "../api/client";

function Published({ slug }) {
  const [notice, setNotice] = useState("");
  const url = location.origin + "/help/" + slug;
  const code = '<script async src="' + location.origin + '/widget.js" data-slug="' + slug + '"></script>';
  async function copy(value, message) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(message);
    } catch { setNotice("Select and copy manually."); }
  }
  return <div className="form">
    <a href={url}>{url}</a>
    <button type="button" className="button secondary" onClick={() => copy(url, "Portal link copied.")}>Copy portal link</button>
    {import.meta.env.VITE_WIDGET !== "false" && <>
      <label>Embed code<textarea readOnly value={code} /></label>
      <button type="button" className="button secondary" onClick={() => copy(code, "Embed code copied.")}>Copy embed code</button>
    </>}
    <p role="status">{notice}</p>
  </div>;
}

export default function Setup({ business, documents, workspaceId }) {
  const enabled = import.meta.env.VITE_PUBLIC_HELP !== "false";
  const defaults = { assistant_name: "Support", personality: "friendly", slug: "", greeting: "How can we help?", hours: "", theme: "#0047ab",
    logo: "", origins: [location.origin], escalation: true, documents: [], published: false };
  const [values, setValues] = useState(enabled ? null : defaults);
  const [saved, setSaved] = useState(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const ready = documents?.filter(doc => doc.status.toLowerCase() === "indexed") || [];
  const ids = ready.filter(doc => values?.documents.includes(doc.id)).map(doc => doc.id);
  function change(key, value) {
    setNotice("");
    setValues({ ...values, [key]: value });
  }
  async function load() {
    setPending(true);
    setError("");
    setNotice("");
    try {
      const data = { ...defaults, ...await assistant(workspaceId) };
      setValues(data);
      setSaved(data);
    } catch (err) { setError(err.message); }
    finally { setPending(false); }
  }
  useEffect(() => {
    if (enabled) load();
  }, [workspaceId]);
  async function save(published) {
    if (!enabled || pending || !documents || (published && !ids.length)) return;
    if (published && !window.confirm("Publish the selected policies? Confirm they contain no private information.")) return;
    const source = published ? values : saved;
    const config = { ...source, published, logo: source.logo || null,
      origins: source.origins.map(origin => origin.trim()),
      documents: published ? ids : ready.filter(doc => source.documents.includes(doc.id)).map(doc => doc.id) };
    setPending(true);
    setError("");
    setNotice("");
    try {
      const response = await assistant(workspaceId, config);
      if (!response.ok) throw new Error("Could not verify the update.");
      setValues(config);
      setSaved(config);
      setNotice(published ? "Published. Only selected policies are public." : "Unpublished. Guest sessions ended.");
    } catch (err) { setError(err.message); }
    finally { setPending(false); }
  }
  return <section className="panel" id="setup" tabIndex={-1}>
    <h2>Assistant setup</h2>
    <p className="hint">Preview your greeting and select the policies customers can read. <a href="#policies">Manage documents</a></p>
    {enabled && <button className="text-button" disabled={pending} onClick={load}>
      {values ? "Reload settings" : "Manage publishing"}
    </button>}
    {values && <form onSubmit={event => { event.preventDefault(); save(true); }}>
      <fieldset disabled={pending} className="form">
        <legend>Workspace branding</legend>
        <label>Public address · /help/
          <input required pattern="[a-z0-9]([a-z0-9]|-){1,62}" value={values.slug}
            title="2 to 63 lowercase letters, numbers or hyphens" onChange={e => change("slug", e.target.value)} />
        </label>
        <label>Assistant name<input required maxLength={60} value={values.assistant_name}
          onChange={e => change("assistant_name", e.target.value)} /></label>
        <label className="filter">Personality for introductions
          <select value={values.personality} onChange={e => change("personality", e.target.value)}>
            <option value="friendly">Friendly</option>
            <option value="formal">Formal</option>
            <option value="concise">Concise</option>
          </select>
        </label>
        <label>Greeting<textarea rows={4} maxLength={300} value={values.greeting} onChange={e => change("greeting", e.target.value)} /></label>
        <label>Support hours<input maxLength={160} value={values.hours} onChange={e => change("hours", e.target.value)} /></label>
        <label>Logo URL (HTTPS)<input type="url" pattern="https://.+" value={values.logo || ""} onChange={e => change("logo", e.target.value)} /></label>
        <label>Accent colour<input type="color" value={values.theme} onChange={e => change("theme", e.target.value)} /></label>
        <label>Allowed origins, separated by commas (keep this portal origin and add each embedding website)<input required value={values.origins.join(",")} onChange={e => change("origins", e.target.value.split(","))} /></label>
        <label className="choice"><input type="checkbox" checked={values.escalation} onChange={e => change("escalation", e.target.checked)} />Automatically create inbox tickets for unanswered questions. Email tracking requires mail delivery.</label>
        <div className="sample" style={{ borderTop: "5px solid " + values.theme }}>
          <p className="hint">Preview · {business}</p>
          {values.logo?.startsWith("https://") && <img referrerPolicy="no-referrer" width="48" alt="" src={values.logo} />}
          <AssistantGreeting settings={values} />
        </div>
        {ready.length ? ready.map(doc => <label key={doc.id} className="choice">
          <input type="checkbox" checked={ids.includes(doc.id)} onChange={e =>
            change("documents", e.target.checked ? [...ids, doc.id] : ids.filter(id => id !== doc.id))} />
          Make {doc.filename} public
        </label>) : <p>Upload a policy and wait for indexing before publishing.</p>}
        {!enabled && <p className="hint">Publishing is unavailable. Preview changes are temporary.</p>}
        <button className="button primary" disabled={!enabled || !ids.length}>Publish selected policies</button>
      </fieldset>
    </form>}
    {pending && <p role="status">Updating assistant…</p>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {saved?.published && <>
      <Published slug={saved.slug} />
      <button className="text-button" disabled={pending || !documents} onClick={() => save(false)}>Unpublish</button>
    </>}
  </section>;
}
