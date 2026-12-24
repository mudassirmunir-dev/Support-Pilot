import { useEffect, useState } from "react";
import { listDocuments } from "../api/client";
import UploadForm from "../components/UploadForm";

export default function Documents({ workspaceId }) {
  const [documents, setDocuments] = useState([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      {loading ? <p role="status">Loading documents...</p>
        : error ? <p role="alert" className="notice error">{error}</p>
        : documents.length ? (
          <ul className="documents">
            {documents.map(({ id, filename, status }) => (
              <li key={id}><span>{filename}</span><strong className="badge">{status}</strong></li>
            ))}
          </ul>
        ) : <p>No policies uploaded yet.</p>}
    </section>
  );
}
