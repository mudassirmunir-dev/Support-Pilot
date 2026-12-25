import { useEffect, useState } from "react";
import { validateUpload } from "../api/validateUpload";
import { changeDocument, listDocuments } from "../api/client";
import Setup from "./Setup";
import UploadForm from "../components/UploadForm";

export default function Documents({ workspaceId, business, setup }) {
  const [documents, setDocuments] = useState([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  async function change(doc, file) {
    if (busy || loading) return;
    setProblem("");
    setNotice("");
    if (file && validateUpload(file)) return setProblem(validateUpload(file));
    const confirmation = file
      ? "Replace " + doc.filename + " with " + file.name + "?"
      : "Permanently delete " + doc.filename + "? Saved chat citations will remain.";
    if (!window.confirm(confirmation)) return;
    setBusy(file ? "Indexing replacement…" : "Deleting policy…");
    try {
      const result = await changeDocument(workspaceId, doc.id, file);
      if (file) {
        if (!result.id) throw new Error("Could not verify replacement. Check the refreshed list.");
        setNotice(result.id === doc.id ? "This version is already current." : "Policy replaced.");
      } else if (result.removed === true) {
        setNotice("Document deleted.");
      } else {
        setProblem("This version is no longer available. Check the refreshed list.");
      }
    } catch (err) {
      setProblem(err.message);
    } finally {
      setBusy("");
      refresh();
    }
  }

  function refresh() {
    setRevision((value) => value + 1);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listDocuments(workspaceId)
      .then((rows) => {
        if (!Array.isArray(rows)) throw new Error("Unexpected document list. Try refreshing.");
        if (active) setDocuments(rows);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [workspaceId, revision]);

  if (setup) return <>
    {error && <p role="alert">{error} <button onClick={refresh}>Retry documents</button></p>}
    <Setup business={business} workspaceId={workspaceId} documents={loading || error ? null : documents} />
  </>;
  return (
    <div>
      <section id="policies" tabIndex={-1} className="panel">
        <h2>Policy documents</h2>
        <UploadForm workspaceId={workspaceId} disabled={!!busy}
          onStart={() => { setProblem(""); setNotice(""); }}
          onUploaded={name => { setNotice(name + " uploaded."); refresh(); }} />
        <div className="list-heading">
          <h3>Documents</h3>
          <button className="text-button" disabled={loading || !!busy} onClick={refresh}>Refresh</button>
        </div>
        {busy && <p role="status">{busy}</p>}
        {problem && <p role="alert" className="notice error">{problem}</p>}
        {notice && <p role="status" className="notice success">{notice}</p>}
        {!loading && !error && <p className="hint">{documents.length} total · {documents.filter(d => d.status.toLowerCase() === "indexed").length} indexed</p>}
        {loading ? <p role="status">Loading documents...</p>
          : error ? <p role="alert" className="notice error">{error}</p>
          : documents.length ? (
            <ul className="documents">
              {documents.map(doc => (
                <li key={doc.id}>
                  <div className="policy-record">
                    <strong>{doc.filename}</strong>
                    <p className="hint" title={doc.id}>Version {doc.id.slice(0, 8)}</p>
                    {doc.status.toLowerCase() === "failed" && <p className="notice error">{doc.error || "Indexing failed. Check that the PDF has readable text."}</p>}
                    <div className="policy-actions">
                      <label>Replace {doc.filename}<input type="file" accept=".pdf" disabled={!!busy} onChange={event => {
                        const file = event.target.files[0];
                        event.target.value = "";
                        if (file) change(doc, file);
                      }} /></label>
                      <button disabled={!!busy} className="text-button" onClick={() => change(doc)}>Delete policy</button>
                    </div>
                  </div>
                  <strong className="badge">{doc.status}</strong>
                </li>
              ))}
            </ul>
          ) : <p>No policies uploaded yet.</p>}
      </section>
      <a className="next-page" href="#setup">Configure your assistant →</a>
    </div>
  );
}
