import { validateUpload } from "../api/validateUpload";
import { useState } from "react";
import { uploadDocument } from "../api/client";

export default function UploadForm({ workspaceId, onUploaded }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.policy.files[0];
    setNotice("");
    setError("");
    const message = validateUpload(file);
    if (message) return setError(message);

    setPending(true);
    try {
      await uploadDocument(workspaceId, file);
      form.reset();
      setNotice(file.name + " uploaded.");
      onUploaded();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="policy">Upload a policy</label>
      <p className="hint" id="limits">One text-based PDF, up to 5 MB.</p>
      <div className="inline-form">
        <input id="policy" name="policy" type="file" accept=".pdf,application/pdf"
          aria-describedby="limits" disabled={pending} onChange={() => { setError(""); setNotice(""); }} />
        <button className="button primary" disabled={pending}>{pending ? "Uploading..." : "Upload PDF"}</button>
      </div>
      {error && <p role="alert" className="notice error">{error}</p>}
      {notice && <p role="status" className="notice success">{notice}</p>}
    </form>
  );
}
