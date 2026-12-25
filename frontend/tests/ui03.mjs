// Run from frontend with npm run test:ui03. Requires local Chrome.
import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5187 },
  define: { "import.meta.env.VITE_UPDATES": JSON.stringify("true"), "import.meta.env.VITE_REPORTS": JSON.stringify("false"), "import.meta.env.VITE_API_URL": JSON.stringify("http://127.0.0.1:8000") },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(45000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/src/api/auth.js*", (route) => route.fulfill({
    contentType: "text/javascript",
    body: [
      'let current = { user: {id: "alice"}, access_token: "alice" };',
      'export async function readSession() { return current; }',
      'export function onSessionChange(fn) {',
      '  window.switchUser = id => { current = id ? {user:{id},access_token:id} : null; fn(current); };',
      '  return () => { delete window.switchUser; };',
      '}',
      'export function signOut() { window.switchUser(null); return Promise.resolve(); }',
      'export function signIn() {} export function signUp() {}',
    ].join("\n"),
  }));
  const messages = [{
    message_id: "m1", question: "Private return question", text: "Within 14 days.",
    sources: [{file: "policy.pdf", page: 1, excerpt: "Original receipt required."}],
  }];
  const tickets = [];
  let attempts = 0;
  await page.route(/\/workspaces(\/|$)/, async (route) => {
    const req = route.request();
    const user = req.headers().authorization?.split(" ")[1];
    const owner = user === "owner";
    const path = new URL(req.url()).pathname;
    const method = req.method();
    const send = (json, status = 200) => route.fulfill({ json, status });
    if (path === "/workspaces") return send([{id:"north", name:"North", role:owner ? "owner" : "customer"}]);
    if (owner && path === "/workspaces/north/members") return send([]);
    if (owner && path === "/workspaces/north/documents") return send([]);
    if (!owner && path === "/workspaces/north/chat") {
      if (method === "GET") return send(user === "alice" ? messages : []);
      const { question } = req.postDataJSON();
      const answer = { message_id:"m2", text:"Please contact support.", mode:"escalate", sources:[] };
      messages.push({ ...answer, question });
      return send(answer);
    }
    if (path === "/workspaces/north/tickets") {
      if (method === "GET") return send(user === "bob" ? [] : tickets);
      if (!owner && method === "POST" && req.postDataJSON().message_id === "m2") {
        if (++attempts === 1) return send({detail:"Try again later"}, 503);
        const ticket = {id:"t1", message_id:"m2", question:messages[1].question, status:"Open", reply:null};
        tickets.push(ticket);
        return send(ticket, 201);
      }
    }
    if (owner && path === "/workspaces/north/tickets/t1" && method === "GET") {
      return send({transcript:[{question:"Gift receipt?",text:"Check with the store."}]});
    }
    if (owner && path === "/workspaces/north/tickets/t1/events") {
      assert.equal(req.postDataJSON().action,"assigned");
      tickets[0].assignee = req.postDataJSON().assignee;
      return send({});
    }
    if (owner && path === "/workspaces/north/tickets/t1" && method === "PATCH") {
      if (Object.keys(req.postDataJSON()).join() !== "reply") return send({detail:"Invalid reply"}, 422);
      Object.assign(tickets[0], req.postDataJSON(), {status:"Resolved"});
      return send(tickets[0]);
    }
    errors.push(method + " " + path);
    return send({detail:"Unexpected request"}, 403);
  });

  const click = (name) => page.getByRole("button", {name, exact:true}).click();
  const see = (text) => page.getByText(text, {exact:true}).first().waitFor();
  const open = () => page.getByText("North", {exact:true}).click();
  const switchTo = async (id) => {
    await page.evaluate((user) => window.switchUser(user), id);
    await open();
  };
  await page.goto(server.resolvedUrls.local[0]);
  await open();
  await page.locator("summary").click();
  await see("Original receipt required.");
  await page.getByLabel("Policy question").fill("Exception request");
  await click("Send");
  await see("Please contact support.");
  const escalate = () => page.getByRole("button", {name:"Open a ticket"}).last().click();
  await escalate();
  await click("Cancel");
  assert.equal(attempts, 0);
  await escalate();
  await click("Confirm ticket");
  await see("Try again later");
  await click("Confirm ticket");
  await page.locator('.jump a[href="#tickets"]').click();
  await see("Open");
  assert.equal(tickets.length, 1);
  await switchTo("owner");
  await page.locator('.jump a[href="#tickets"]').click();
  await see("Support queue");
  assert.equal(await page.locator('[role="log"]').count(), 0);
  await click("View transcript and assignment");
  await see("Check with the store.");
  await click("Assign ticket");
  await see("Assigned to you");
  await page.getByLabel("Reply to customer").fill("Exception approved.");
  await click("Reply and resolve");
  await see("Resolved");
  assert.equal(tickets[0].reply, "Exception approved.");
  await page.reload();
  await open();
  await page.locator('.jump a[href="#tickets"]').click();
  await see("Resolved");
  await see("Exception approved.");
  await page.locator('.jump a[href="#chat"]').click();
  await see("Ticket created. Follow it in My tickets.");
  assert.equal(await page.getByRole("button", {name:"Open a ticket"}).count(), 1);
  await page.getByLabel("Policy question").fill("Unsent private draft");
  await click("Sign out");
  await see("Create your workspace");
  await switchTo("bob");
  await page.locator('.jump a[href="#tickets"]').click();
  await see("No tickets yet.");
  await page.locator('.jump a[href="#chat"]').click();
  await see("Ask a question about this business’s policies.");
  assert.equal(await page.getByLabel("Policy question").inputValue(), "");
  assert.equal(await page.locator("summary, .tickets article, [role=log] article").count(), 0);
  assert.deepEqual(errors, []);
  console.log("UI-03 passed: history, citation, confirmation, retry, resolution, reload and session isolation.");
} finally {
  await browser?.close();
  await server.close();
}
