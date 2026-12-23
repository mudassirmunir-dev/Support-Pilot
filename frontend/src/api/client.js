import { readSession } from "./auth";

const apiUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function request(path, options = {}) {
  const session = await readSession();
  if (!session?.access_token) throw new Error("Your session has expired. Please sign in again.");

  let response;
  try {
    response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("SupportPilot’s API is unavailable. Start the backend and try again.");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(payload.detail)
      ? payload.detail.map((item) => item.msg).join(" ")
      : payload.detail;
    throw new Error(detail || payload.message || "The request could not be completed.");
  }
  return payload;
}

export function createWorkspace(name) {
  return request("/workspaces", { method: "POST", body: JSON.stringify({ name }) });
}

export function listWorkspaces() {
  return request("/workspaces");
}

function documentsPath(id) {
  return `/workspaces/${encodeURIComponent(id)}/documents`;
}

export function listDocuments(id) {
  return request(documentsPath(id));
}

export function uploadDocument(id, file) {
  const body = new FormData();
  body.append("file", file);
  return request(documentsPath(id), { method: "POST", body });
}
