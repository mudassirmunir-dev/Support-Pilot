import { useEffect, useState } from "react";
import { validateUpload } from "../api/validateUpload";
import { changeDocument, updatesEnabled, listDocuments } from "../api/client";
import UploadForm from "../components/UploadForm";

export default function Documents({ workspaceId }) {
  const [documents, setDocuments] = useState([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  async function change(doc, file) {
    setProblem("");
    setNotice("");
    if (file && validateUpload(file)) return setProblem(validateUpload(file));
    if (!window.confirm((file ? "Replace " : "Permanently delete ") + doc.filename + "?")) return;
    setBusy(true);
    try {
      await changeDocument(workspaceId, doc.id, file);
      setNotice(file ? "Replacement submitted." : "Document deleted.");
      refresh();
    } catch (err) { setProblem(err.message); }
    finally { setBusy(false); }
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

  return (
    <section id="policies" tabIndex={-1} className="panel">
      <h2>Policy documents</h2>
      <UploadForm workspaceId={workspaceId} onUploaded={refresh} />
      <div className="list-heading">
        <h3>Documents</h3>
        <button className="text-button" disabled={loading} onClick={refresh}>Refresh</button>
      </div>
      {problem && <p role="alert" className="notice error">{problem}</p>}
      {notice && <p role="status" className="notice success">{notice}</p>}
      {!loading && !error && <p className="hint">{documents.length} total · {documents.filter(d => d.status.toLowerCase() === "indexed").length} indexed</p>}
      {loading ? <p role="status">Loading documents...</p>
        : error ? <p role="alert" className="notice error">{error}</p>
        : documents.length ? (
          <ul className="documents">
            {documents.map(doc => (
              <li key={doc.id}>
                <div>
                  <span>{doc.filename}</span> {doc.version != null && <span>v{doc.version}</span>}
                  {doc.status.toLowerCase() === "failed" && <p className="notice error">{doc.error || "Indexing failed. Check that the PDF has readable text."}</p>}
                  {updatesEnabled && <div className="form">
                    <label>Replace {doc.filename}<input type="file" accept=".pdf" disabled={busy} onChange={event => {
                      const file = event.target.files[0];
                      event.target.value = "";
                      if (file) change(doc, file);
                    }} /></label>
                    <button disabled={busy} className="text-button" onClick={() => change(doc)}>Delete policy</button>
                  </div>}
                </div>
                <strong className="badge">{doc.status}</strong>
              </li>
            ))}
          </ul>
        ) : <p>No policies uploaded yet.</p>}
    </section>
  );
}
