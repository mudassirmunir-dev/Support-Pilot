import { useEffect, useState } from "react";

export default function useRecords(load, workspaceId, revision = 0) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError("");
    load(workspaceId, signal)
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("Unexpected response. Please retry.");
        if (!signal.aborted) setRows(data);
      })
      .catch((err) => { if (!signal.aborted) setError(err.message); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [load, workspaceId, revision, version]);

  return { rows, setRows, loading, error, refresh: () => setVersion((n) => n + 1) };
}
