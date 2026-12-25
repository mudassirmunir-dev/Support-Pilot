import { validateUpload } from "../api/validateUpload";
import { useState } from "react";
import { uploadDocument } from "../api/client";

export default function UploadForm({ workspaceId, onUploaded, disabled, onStart }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.policy.files[0];
    onStart();
    setError("");
    const message = validateUpload(file);
    if (message) return setError(message);

    setPending(true);
    try {
      await uploadDocument(workspaceId, file);
      form.reset();
      onUploaded(file.name);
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
          aria-describedby="limits" disabled={pending || disabled} onChange={() => { setError(""); onStart(); }} />
        <button className="button primary" disabled={pending || disabled}>{pending ? "Uploading..." : "Upload PDF"}</button>
      </div>
      {pending && <p role="status">Uploading and indexing your PDF…</p>}
      {error && <p role="alert" className="notice error">{error}</p>}
    </form>
  );
}
