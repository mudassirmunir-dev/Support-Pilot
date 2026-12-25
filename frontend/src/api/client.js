import { readSession } from "./auth";

const apiUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function request(path, options = {}) {
  const session = await readSession();
  if (!session?.access_token) throw new Error("Your session has expired. Please sign in again.");

  let response;
  try {
    response = await fetch(`${apiUrl}${path}`, {
      cache: "no-store",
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
    if (response.status === 401 || response.status === 403) {
      window.dispatchEvent(new CustomEvent("access-denied", {
        detail: { user: session.user.id, status: response.status, path },
      }));
    }
    const detail = Array.isArray(payload.detail)
      ? payload.detail.map((item) => item.msg).join(" ")
      : payload.detail;
    const error = new Error(detail || payload.message || "The request could not be completed.");
    error.status = response.status;
    throw error;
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

async function allPages(path, signal, size) {
  const rows = [];
  for (let offset = 0; ; offset += size) {
    const batch = await request(path + (offset ? "?offset=" + offset : ""), { signal });
    if (!Array.isArray(batch)) throw new Error("Unexpected record list. Try refreshing.");
    rows.push(...batch);
    if (batch.length < size) return rows;
  }
}

export function listDocuments(id) {
  return allPages(documentsPath(id), undefined, 1000);
}

export function uploadDocument(id, file) {
  const body = new FormData();
  body.append("file", file);
  return request(documentsPath(id), { method: "POST", body });
}

function workspacePath(id, resource) {
  return "/workspaces/" + encodeURIComponent(id) + "/" + resource;
}

export function listMessages(id, signal) {
  return allPages(workspacePath(id, "chat"), signal, 1000);
}

export function askQuestion(id, question, request_id) {
  return request(workspacePath(id, "chat"), {
    method: "POST", body: JSON.stringify({ question, request_id }),
  });
}

export function listTickets(id, signal) {
  return allPages(workspacePath(id, "tickets"), signal, 100);
}

export function createTicket(id, messageId) {
  return request(workspacePath(id, "tickets"), {
    method: "POST", body: JSON.stringify({ message_id: messageId }),
  });
}

export function resolveTicket(id, ticketId, reply) {
  return request(workspacePath(id, "tickets/" + encodeURIComponent(ticketId)), {
    method: "PATCH", body: JSON.stringify({ reply }),
  });
}

export { request, apiUrl };
export const membersEnabled = import.meta.env.VITE_MEMBERS !== "false";
export const ticketEventsEnabled = import.meta.env.VITE_UPDATES !== "false";

const post = (path, values) => request(path, { method: "POST", body: JSON.stringify(values) });
export const invitation = (token, action) => post("/invitations/" + action, { token });
export const listMembers = (id, signal) => request(workspacePath(id, "members"), { signal });
export const invite = (id, email) => post(workspacePath(id, "invitations"), { email });
export const memberAction = (id, target, action) => {
  const resource = action === "remove" ? "members/" : "invitations/";
  return post(workspacePath(id, resource + encodeURIComponent(target) + "/" + action), {});
};
export function changeDocument(id, doc, file) {
  const path = workspacePath(id, "documents/" + encodeURIComponent(doc));
  if (!file) return request(path, { method: "DELETE" });
  const body = new FormData();
  body.append("file", file);
  return request(path, { method: "PUT", body });
}
export const ticketEvent = (id, ticket, event) =>
  post(workspacePath(id, "tickets/" + encodeURIComponent(ticket) + "/events"), event);

export const reportsEnabled = import.meta.env.VITE_REPORTS !== "false";
export function report(id, view, signal, offset) {
  const path = id ? workspacePath(id, view) : "/admin/" + view;
  return request(path + (offset ? "?offset=" + offset : ""), { signal });
}
export const assistant = (id, settings) => request(workspacePath(id, "assistant"),
  settings ? { method: "PUT", body: JSON.stringify(settings) } : {});
export const changeRole = (id, user, role) => request(workspacePath(id, "members/" + encodeURIComponent(user)), {
  method: "PATCH", body: JSON.stringify({ role }),
});
export const billing = (id, action) => post(workspacePath(id, "billing/" + action), {});
export const pauseBusiness = (id, paused) => post("/admin/businesses/" + encodeURIComponent(id) + (paused ? "/resume" : "/pause"), {});
