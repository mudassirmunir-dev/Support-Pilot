import { useState } from "react";
import { publishPortal } from "../api/client";

const fields = [
  ["assistant", "Assistant name"], ["greeting", "Greeting"], ["personality", "Personality"],
  ["hours", "Support hours"], ["escalation", "When to involve the team"],
  ["domain", "Allowed website origin", "url"], ["slug", "Portal slug"],
  ["color", "Accent colour", "color"],
];

function Published({ slug }) {
  const [notice, setNotice] = useState("");
  const url = location.origin + "/help/" + slug;
  const code = '<script async src="' + location.origin + '/widget.js" data-slug="' + slug + '"></script>';
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setNotice("Embed code copied.");
    } catch { setNotice("Select and copy the code manually."); }
  }
  return <div className="form">
    <a href={url}>{url}</a>
    {import.meta.env.VITE_WIDGET === "true" && <>
      <label>Embed code<textarea readOnly value={code} /></label>
      <button type="button" className="button secondary" onClick={copy}>Copy embed code</button>
    </>}
    <p role="status">{notice || "Portal published."}</p>
  </div>;
}

export default function Setup({ business, documents, workspaceId }) {
  const [values, setValues] = useState({ assistant: "Support", greeting: "How can we help?", color: "#0047ab" });
  const [selected, setSelected] = useState([]);
  const [logo, setLogo] = useState("");
  const [pending, setPending] = useState(false);
  const [published, setPublished] = useState("");
  const [error, setError] = useState("");
  const ready = documents?.filter(doc => doc.status.toLowerCase() === "indexed") || [];
  const ids = ready.filter(doc => selected.includes(doc.id)).map(doc => doc.id);
  const enabled = import.meta.env.VITE_PUBLIC_HELP === "true";
  async function publish(event) {
    event.preventDefault();
    if (!enabled || !ids.length || pending) return;
    if (!window.confirm("Make the selected policies public? Confirm they contain no private information.")) return;
    setPending(true);
    setError("");
    try {
      const data = await publishPortal(workspaceId, { ...values, logo, document_ids: ids });
      if (!data.published || data.slug !== values.slug || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(data.slug)) {
        throw new Error("Publication could not be verified.");
      }
      setPublished(data.slug);
    } catch (err) { setError(err.message); }
    finally { setPending(false); }
  }
  return <section className="panel" id="setup" tabIndex={-1}>
    <h2>Assistant setup</h2>
    <p className="hint">1. Upload a PDF · 2. Preview your assistant · 3. Choose public policies</p>
    <details className="record">
      <summary>Customize and preview</summary>
      <form onSubmit={publish}>
        <fieldset disabled={pending} className="form">
          <legend>Workspace branding</legend>
          {fields.map(([key, label, type]) => <label key={key}>{label}
            <input type={type || "text"} value={values[key] || ""} required={["assistant", "slug", "greeting"].includes(key)}
              pattern={key === "slug" ? "[a-z0-9]([a-z0-9]|-){0,62}" : undefined}
              onChange={e => setValues({ ...values, [key]: e.target.value })} />
          </label>)}
          <label>Logo (PNG or JPEG, up to 100 KB)
            <input type="file" accept="image/png,image/jpeg" onChange={event => {
              const file = event.target.files[0];
              setLogo("");
              setError("");
              if (!file) return;
              if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 102400) {
                event.target.value = "";
                return setError("Choose a PNG or JPEG under 100 KB.");
              }
              const reader = new FileReader();
              reader.onload = () => setLogo(reader.result);
              reader.readAsDataURL(file);
            }} />
          </label>
          <div className="sample" style={{ borderTop: "5px solid " + values.color }}>
            <p className="hint">Preview only · {business}</p>
            {logo && <img width="48" alt="" src={logo} />}
            <h3>{values.assistant}</h3><p>{values.greeting}</p><p>{values.hours}</p>
          </div>
          {ready.length ? ready.map(doc => <label key={doc.id} className="choice">
            <input type="checkbox" checked={ids.includes(doc.id)} onChange={e =>
              setSelected(e.target.checked ? [...ids, doc.id] : ids.filter(id => id !== doc.id))} />
            Make {doc.filename} public
          </label>) : <p>No indexed policies available for publication.</p>}
          {!enabled && <p className="hint">Publishing is unavailable. Preview changes are temporary.</p>}
          <button className="button primary" disabled={!enabled || !ids.length || pending}>{pending ? "Publishing…" : "Publish portal"}</button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
      </form>
      {published && <Published slug={published} />}
    </details>
  </section>;
}
