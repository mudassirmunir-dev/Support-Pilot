const api = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export async function publicPost(path, body, signal) {
  const response = await fetch(api + path, {
    method: "POST", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal,
  });
  if (response.status === 409) throw new Error("Already submitted. Check your chat or use Contact support.");
  if (response.status === 429) throw new Error("Request limit reached. Please try later or contact the store.");
  if ([401, 403, 410].includes(response.status)) throw new Error("Session expired or access unavailable. Reload to try again.");
  if (!response.ok) throw new Error("Request unavailable. Check your details and try again.");
  return response.json();
}
