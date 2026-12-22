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
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new Error("SupportPilot’s API is unavailable. Start the backend and try again.");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.detail || payload.message || "The request could not be completed.");
  return payload;
}

export function createWorkspace(name) {
  return request("/workspaces", { method: "POST", body: JSON.stringify({ name }) });
}

export function listWorkspaces() {
  return request("/workspaces");
}
