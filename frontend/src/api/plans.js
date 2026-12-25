import { useEffect, useState } from "react";

export default function usePlans(enabled = true) {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const api = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
    fetch(api + "/plans", { signal: controller.signal, credentials: "omit", cache: "no-store" })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => {
        for (const name of ["free", "pro"]) {
          const plan = data.plans[name];
          if (![plan.documents, plan.monthly_requests].every(Number.isInteger)) throw new Error();
        }
        if (!controller.signal.aborted) setCatalog(data);
      }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [enabled, revision]);
  return { catalog, error, retry() { setError(false); setRevision(n => n + 1); } };
}
