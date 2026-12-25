// From frontend, run npm run test:ui04 with Chrome installed.
// All sessions and API responses are fictional. Never connect to production.
import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const output = process.env.UI_SCREENSHOTS || "../docs/screenshots/ui04";
await mkdir(output, { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5188, hmr: false },
  define: {
    "import.meta.env.VITE_API_URL": JSON.stringify("http://127.0.0.1:8000"),
    "import.meta.env.VITE_REPORTS": JSON.stringify("false"),
    "import.meta.env.VITE_PUBLIC_HELP": JSON.stringify("false"),
    "import.meta.env.VITE_MEMBERS": JSON.stringify("false"),
    "import.meta.env.VITE_UPDATES": JSON.stringify("false"),
  },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: {width:390,height:844} });
  page.setDefaultTimeout(12000);
  page.setDefaultNavigationTimeout(45000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/src/api/auth.js*", route => route.fulfill({
    contentType: "text/javascript",
    body: [
      'const session = id => id ? {user:{id,email:id+"@example.test"},access_token:id} : null;',
      'let current = session(sessionStorage.getItem("fixture"));',
      'export async function readSession(){ return current; }',
      'export function onSessionChange(fn){',
      '  window.changeAccount = id => { sessionStorage.setItem("fixture",id); current=session(id); fn(current); };',
      '  return () => {delete window.changeAccount;};',
      '}',
      'export async function signIn({email}){window.changeAccount(email.split("@")[0]);}',
      'export async function signOut(){window.changeAccount("");}',
      'export function signUp(){}',
    ].join("\n"),
  }));
  const question = "How long do I have to return an item?";
  const exception = "Can I return a gift without a receipt?";
  const reply = "Please bring the gift order number so we can check the purchase.";
  const policy = days => ({
    message_id:"returns", question, mode:"answer", text:"You can return unused items within " + days + " days of delivery.",
    sources:[{file:"policy.pdf", version:"d1", page:1, excerpt:"Return unused items within " + days + " days of delivery."}],
  });
  const history = [policy(14)];
  const tickets = [];
  const docs = [];
  let replacements = 0, deletions = 0;
  let failWorkspaces = true, failChat = true, failQuestion = true, failUpload = true, failReply = true;
  await page.route(/\/workspaces(\/|$)/, async route => {
    const req = route.request();
    const user = req.headers().authorization?.split(" ")[1];
    const owner = user === "north.owner";
    const south = user === "south.customer";
    const id = south ? "south" : "north";
    const path = new URL(req.url()).pathname;
    const method = req.method();
    const send = (json,status=200) => route.fulfill({json,status});
    if (path === "/workspaces") {
      if (failWorkspaces) { return route.abort(); }
      return send([{id,name:south ? "South Store" : "North Store",role:owner ? "owner" : "customer"}]);
    }
    const prefix = "/workspaces/" + id;
    if (owner && path === prefix+"/documents") {
      if (method === "GET") return send(docs);
      if (failUpload) { failUpload=false; return send({detail:"Upload a readable text PDF with a filename"},422); }
      docs.push({id:"d1",filename:"policy.pdf",status:"indexed"});
      return send(docs[0],201);
    }
    if (owner && path === prefix + "/documents/d1" && method === "PUT") {
      assert.match(req.headers()["content-type"], /^multipart\/form-data; boundary=/);
      assert.ok(req.postDataBuffer().includes('name="file"'));
      if (++replacements === 1) return send({detail:"Policy changed or already exists. Refresh and retry."},409);
      docs[0] = {id:"d2",filename:"policy.pdf",status:"indexed"};
      return send(docs[0]);
    }
    if (owner && method === "DELETE" && path === prefix + "/documents/d2") {
      docs.length = 0;
      deletions++;
      return send({removed:false});
    }
    if (!owner && path === prefix+"/chat") {
      if (failChat) { return send({detail:"History is temporarily unavailable."},503); }
      if (method === "GET") return send(south ? [policy(30)] : history);
      if (failQuestion) { failQuestion=false; return route.abort(); }
      const answer = {message_id:"gift",question:req.postDataJSON().question,mode:"escalate",
        text:"The policy does not cover gift exceptions. Ask the store for help.",sources:[]};
      history.push(answer);
      return send(answer);
    }
    if (path === prefix+"/tickets") {
      if (method === "GET") return send(south ? [] : tickets);
      if (!owner && req.postDataJSON().message_id === "gift") {
        tickets.push({id:"1042",message_id:"gift",question:exception,status:"Open",reply:null});
        return send(tickets[0],201);
      }
    }
    if (owner && path === prefix+"/tickets/1042" && method === "PATCH") {
      if (failReply) { failReply=false; return send({detail:"Reply could not be saved."},503); }
      Object.assign(tickets[0], {status:"Resolved",reply:req.postDataJSON().reply});
      return send(tickets[0]);
    }
    errors.push(method+" "+path);
    return send({detail:"Unexpected request"},403);
  });

  const click = name => page.getByRole("button",{name,exact:true}).first().click();
  const see = text => page.getByText(text,{exact:true}).first().waitFor();
  const open = async name => { await page.getByText(name,{exact:true}).click(); };
  const account = id => page.evaluate(id => window.changeAccount(id),id);
  const fit = async label => {
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width,height:844});
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(scroll <= width, label+" overflows at "+width+"px: "+scroll);
    }
    await page.setViewportSize({width:390,height:844});
    console.log("Layout passed:",label);
  };
  const shot = async (name,width=390) => {
    await page.setViewportSize({width,height:844});
    await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0,0); });
    await page.screenshot({path:output+"/"+name+(process.env.UI_JPEG ? ".jpg" : ".png"),quality:process.env.UI_JPEG ? 78 : undefined,fullPage:true,animations:"disabled",
      style:'body::before {content:"SUPPORTPILOT    /    FICTIONAL DEMO    /    SIMULATED API";display:block;background:#172b50;color:white;text-align:center;font:600 11px/1.5 system-ui;letter-spacing:.06em;padding:9px 4px;}'});
  };

  await page.goto(server.resolvedUrls.local[0]);
  await see("Create your workspace");
  await fit("landing");
  await shot("home",1280);
  await page.emulateMedia({reducedMotion:"reduce"});
  assert.equal(await page.locator(".phone .device-bubble").evaluate(el => getComputedStyle(el).animationName),"none");
  for (const [route, heading] of [["features","One place for answers and follow-up."],["about","Why we built SupportPilot."],["contact","Contact SupportPilot"]]) {
    await page.locator('footer nav a[href="/'+route+'"]').click();
    await page.waitForURL("**/"+route);
    await page.reload();
    await see(heading);
    await fit(route);
  }
  await page.getByRole("link",{name:"Pricing",exact:true}).last().press("Enter");
  await page.waitForURL("**/pricing");
  await see("Pricing and plan limits");
  await fit("pricing");
  await click("Create your workspace");
  await see("Create your account");
  await fit("registration");
  await page.reload();
  await see("Create your account");
  await click("Sign in");
  await see("Welcome back");
  await fit("login");
  await click("Forgot password?");
  await see("Reset your password");
  await page.goBack();
  await see("Welcome back");
  await page.getByLabel("Email").fill("north.customer@example.test");
  await page.getByLabel("Password").fill("fictional-demo-only");
  await click("Sign in");
  await see("Retry workspaces");
  failWorkspaces = false;
  await click("Retry workspaces");
  await see("North Store");
  await fit("dashboard");
  await open("North Store");
  await see("Retry history");
  failChat = false;
  await click("Retry history");
  await see(question);
  await page.locator("summary").click();
  await see(policy(14).sources[0].excerpt);
  await see("Cited version d1");
  await fit("history");
  await shot("north");
  const draft = page.getByLabel("Policy question");
  await draft.fill(exception);
  await click("Send");
  await page.getByRole("alert").waitFor();
  assert.equal(await draft.inputValue(),exception);
  await click("Send");
  await see(exception);
  await page.getByRole("button",{name:"Open a ticket"}).last().click();
  await see("Confirm ticket");
  await fit("confirmation");
  await shot("confirm",1280);
  await click("Confirm ticket");
  await page.locator('.jump a[href="#tickets"]').click();
  await see("Open");
  await page.reload();
  await open("North Store");
  await page.locator('.jump a[href="#tickets"]').click();
  await see("Open");
  await page.locator('.jump a[href="#chat"]').click();
  await see("Ticket created. Follow it in My tickets.");
  await draft.fill("Private unsent draft");
  await account("north.owner");
  await open("North Store");
  await page.locator("#policies").waitFor();
  assert.equal(await page.locator('[role="log"]').count(),0);
  const file = page.locator("#policy");
  await file.setInputFiles({name:"empty.pdf",mimeType:"application/pdf",buffer:Buffer.alloc(0)});
  await click("Upload PDF");
  await page.getByText(/PDF is empty/).waitFor();
  await file.setInputFiles({name:"scan.pdf",mimeType:"application/pdf",buffer:Buffer.from("fictional")});
  await click("Upload PDF");
  await see("Upload a readable text PDF with a filename");
  await fit("upload error");
  await shot("upload-error");
  await file.setInputFiles("../data/samples/north/policy.pdf");
  await click("Upload PDF");
  await see("indexed");
  await page.locator('.jump a[href="#setup"]').click();
  await page.getByLabel("Greeting").fill("Rae");
  await see("Rae");
  assert.ok(await page.getByRole("button",{name:"Publish selected policies"}).isDisabled());
  await fit("setup");
  await page.locator('.jump a[href="#tickets"]').click();
  const response = page.getByLabel("Reply to customer");
  await response.fill(reply);
  await click("Reply and resolve");
  await see("Reply could not be saved.");
  assert.equal(await response.inputValue(),reply);
  await click("Reply and resolve");
  await see("Resolved");
  await see(reply);
  await page.getByLabel("Find a ticket").fill("1042");
  await page.locator(".tickets summary").press("Enter");
  await see("100% resolved");
  await page.getByLabel("Opened on").fill("2000-01-01");
  await see("No matching tickets.");
  await click("Clear search and date");
  await see(reply);
  await fit("owner queue");
  await shot("owner",1280);
  assert.equal(await page.locator("#members").count(),0);
  await page.locator('.jump a[href="#policies"]').click();
  const replacement = page.getByLabel("Replace policy.pdf");
  const confirm = () => page.once("dialog", dlg => dlg.accept());
  confirm();
  await replacement.setInputFiles("../data/samples/south/policy.pdf");
  await see("Policy changed or already exists. Refresh and retry.");
  await see("Version d1");
  confirm();
  await replacement.setInputFiles("../data/samples/south/policy.pdf");
  await see("Version d2");
  await see("Policy replaced.");
  page.once("dialog", dlg => dlg.dismiss());
  await click("Delete policy");
  assert.equal(deletions,0);
  confirm();
  await click("Delete policy");
  await see("This version is no longer available. Check the refreshed list.");
  await see("No policies uploaded yet.");
  assert.equal(deletions,1);
  await account("north.customer");
  await open("North Store");
  await page.locator('.jump a[href="#tickets"]').click();
  await see(reply);
  await page.locator('.jump a[href="#chat"]').click();
  await see(question);
  assert.equal(await draft.inputValue(),"");
  await fit("customer tracking");
  await shot("resolved",1280);
  await click("Sign out");
  await see("Create your workspace");
  await page.reload();
  await see("Create your workspace");
  await account("south.customer");
  await open("South Store");
  await page.locator('.jump a[href="#tickets"]').click();
  await see("No tickets yet.");
  await page.locator('.jump a[href="#chat"]').click();
  await page.locator("summary").click();
  await see(policy(30).sources[0].excerpt);
  assert.doesNotMatch(await page.locator("body").innerText(),/14 days|1042|gift|north\.customer/i);
  await shot("south");
  history[0].mode = "excerpt";
  history[0].text = history[0].sources[0].excerpt;
  await account("north.customer");
  await open("North Store");
  await see("Policy excerpt");
  await page.locator('.jump a[href="#tickets"]').click();
  await see(reply);
  await shot("fallback",1280);
  assert.deepEqual(errors,[]);
  console.log("UI-04 passed. Eight fictional screenshots saved in",output);
} finally {
  await browser?.close();
  await server.close();
}
