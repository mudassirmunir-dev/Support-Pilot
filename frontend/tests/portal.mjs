import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5197, hmr: false },
  define: {
    "import.meta.env.VITE_API_URL": JSON.stringify("http://127.0.0.1:8000"),
    "import.meta.env.VITE_PUBLIC_HELP": JSON.stringify("true"),
    "import.meta.env.VITE_REPORTS": JSON.stringify("true"),
    "import.meta.env.VITE_WIDGET": JSON.stringify("true"),
  },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({channel:"chrome"});
  const page = await browser.newPage({isMobile:true, viewport:{width:320,height:640}});
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(45000);
  const base = server.resolvedUrls.local[0];
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  const see = text => page.getByText(text,{exact:true}).first().waitFor();
  const fit = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const output = process.env.UI_SCREENSHOTS;
  async function shot(name) {
    if (!output) return;
    await mkdir(output, { recursive:true });
    await page.screenshot({path:output+"/"+name+".jpg", fullPage:true, quality:78, animations:"disabled",
      style:'body::before {content:"FICTIONAL DEMO  /  SIMULATED API";display:block;background:#101010;color:white;text-align:center;font:600 12px system-ui;padding:8px;}'});
  }
  let expired = false, auth = false;
  await page.route("**/src/api/auth.js*", route => {
    auth = true;
    return route.fulfill({contentType:"text/javascript",body:
      'export async function readSession(){ if (!location.search) return null; return {user:{id:"owner",email:"owner@example.test",app_metadata:{platform_admin:location.search==="?admin"}},access_token:"fixture"} }'+
      'export function onSessionChange(){return ()=>{}} export function signOut(){} export function signUp(){} export function signIn(){}'});
  });
  await page.route("http://127.0.0.1:8000/help/**", route => {
    const req = route.request();
    if (req.headers().authorization || req.headers().cookie) errors.push("Unexpected credentials");
    if (req.url().includes("missing")) return route.fulfill({status:404,json:{}});
    if (req.url().endsWith("/sessions")) return route.fulfill({json:{official:req.url().includes("/supportpilot/"),
      name:"North Store", assistant_name:"Rae", personality:"formal", escalation:true, greeting:"What would you like to know?",
      token:"public-only", theme:"#0047AB"}});
    assert.equal(req.postDataJSON().token,"public-only");
    if (req.url().endsWith("/tickets")) {
      assert.equal(req.postDataJSON().message_id,"m1");
      return route.fulfill({json:{reference:"G104"}});
    }
    if (req.url().endsWith("/contact")) {
      assert.equal(req.postDataJSON().question,"How can I reach you?");
      assert.match(req.postDataJSON().request_id, /^[a-f0-9-]{36}$/);
      return route.fulfill({json:{reference:"G105"}});
    }
    return expired ? route.fulfill({status:410,json:{}}) : route.fulfill({json:{
      message_id:"m1",text:"Within 14 days.",sources:[{file:"Returns.pdf",page:2,excerpt:"Return gifts within 14 days.",version:"private-id"}]}});
  });
  await page.goto(base+"help/missing");
  await see("Store unavailable");
  await page.goto(base+"help/north");
  await see("Welcome. Your assistant is Rae.");
  await page.getByText("What is the return policy?").press("Enter");
  await page.getByLabel("Policy question").press("Enter");
  await see("Within 14 days.");
  await page.locator(".citation summary").press("Enter");
  await see("Return gifts within 14 days.");
  assert.doesNotMatch(await page.locator("body").innerText(), /private-id/);
  await fit();
  await shot("portal");
  for (const [label, reference] of [["Open a ticket","G104"],["Contact support","G105"]]) {
    await page.getByText(label,{exact:true}).click();
    if (reference === "G105") await page.getByLabel("Message",{exact:true}).fill("How can I reach you?");
    await page.getByRole("textbox",{name:"Email for tracking"}).fill("guest@example.test");
    await page.getByRole("button",{name:"Confirm ticket"}).click();
    await page.getByText("Ticket "+reference+" created.",{exact:false}).waitFor();
  }
  await page.reload();
  await see("North Store");
  assert.equal(await page.locator("article").count(),0);
  await page.goto(base+"widget/north");
  await page.getByText("Open chat").press("Enter");
  await see("North Store");
  await fit();
  expired = true;
  await page.getByLabel("Policy question").fill("Another question");
  await page.getByLabel("Policy question").press("Enter");
  await page.getByText(/Session expired/).waitFor();
  await page.keyboard.press("Escape");
  await see("Open chat");
  assert.equal(await page.locator("button:focus").innerText(),"Open chat");
  await page.route("http://127.0.0.1:8000/track", route => {
    if (route.request().postDataJSON().token === "expired") return route.fulfill({status:403,json:{}});
    assert.equal(route.request().postDataJSON().token,"private-link");
    return route.fulfill({json:{reference:"G104",status:"Resolved",question:"Returns?",
      events:[{id:"1",action:"resolved",author_role:"owner",text:"Bring the receipt."}]}});
  });
  await page.goto(base+"#track=private-link");
  await see("Ticket G104 · Resolved");
  assert.equal(page.url(),base+"track");
  await page.reload();
  await see("Ticket G104 · Resolved");
  await page.goto(base+"track#track=expired");
  await see("Tracking unavailable. The link may have expired.");
  assert.doesNotMatch(await page.locator("body").innerText(),/G104|receipt/);
  assert.equal(auth,false);
  await page.goto(base);
  await page.locator("footer").getByRole("link",{name:"Contact"}).click();
  await page.getByLabel("Store address").fill("north");
  await page.getByRole("button",{name:"Contact your store"}).click();
  await page.getByLabel("Message",{exact:true}).waitFor();
  assert.equal(page.url(),base+"help/north#contact");
  await page.goto(base+"contact");
  await page.getByText("Contact the team").click();
  await page.getByLabel("Message",{exact:true}).waitFor();
  assert.equal(page.url(),base+"help/supportpilot#contact");
  await page.route(/\/workspaces(\/|$)/, route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/workspaces") return route.fulfill({json:[{id:"n",role:"owner",name:"North Store"}]});
    if (path.endsWith("/dashboard")) return route.fulfill({json:{
      monthly_questions:42, messages:87, customers:12, documents:3, tickets:10,
      resolved:8, resolution_rate:0.8, plan:"free"
    }});
    if (path.endsWith("/analytics")) return route.fulfill({json:{monthly_questions:248,secret:"hidden-field"}});
    if (path.endsWith("/documents")) return route.fulfill({json:[{id:"d1",filename:"Returns.pdf",status:"indexed"}]});
    if (path.endsWith("/assistant")) {
      if (route.request().method() === "GET") return route.fulfill({json:{}});
      assert.equal(route.request().method(),"PUT");
      assert.equal(route.request().postDataJSON().assistant_name,"Rae");
      assert.equal(route.request().postDataJSON().personality,"formal");
      assert.deepEqual(route.request().postDataJSON().documents,["d1"]);
      return route.fulfill({json:{ok:true}});
    }
    return route.fulfill({json:[]});
  });
  await page.goto(base+"?workspace=n");
  await see("80%");
  assert.equal(await page.locator(".metric-grid > *").count(),6);
  for (const width of [320,390,768,1280]) {
    await page.setViewportSize({width,height:900});
    await fit();
  }
  if (output) await page.screenshot({path:output+"/dashboard.png",animations:"disabled"});
  await page.setViewportSize({width:320,height:640});
  await page.getByRole("button",{name:/Resolved tickets/}).click();
  assert.equal(await page.locator(".reports select").inputValue(),"analytics");
  await see("248");
  assert.doesNotMatch(await page.locator("body").innerText(), /hidden-field|Platform administration/);
  await page.locator('.jump a[href="#setup"]').click();
  await page.getByText("Reload settings").waitFor();
  assert.equal(await page.locator("#reports, #policies").count(),0);
  await page.reload();
  await page.getByText("Reload settings").waitFor();
  await page.getByLabel("Public address").fill("north");
  await page.getByLabel("Assistant name").fill("Rae");
  await page.getByLabel("Personality for introductions").selectOption("formal");
  await see("Welcome. Your assistant is Rae.");
  const publish = page.getByText("Publish selected policies");
  assert(await publish.isDisabled());
  await page.getByLabel("Make Returns.pdf public").check();
  page.once("dialog",dialog => dialog.accept());
  await publish.click();
  await see("Published. Only selected policies are public.");
  assert.match(await page.getByLabel("Embed code").inputValue(),/data-slug="north"/);
  await fit();
  let revoked = false;
  await page.route("**/admin/*", route => revoked
    ? route.fulfill({status:403,json:{detail:"Access changed"}})
    : route.fulfill({json:route.request().url().endsWith("/usage")
      ? [{name:"North Store",month:"2026-01-01",questions:57}] : [{name:"Fictional admin record"}]}));
  await page.goto(base+"?admin");
  await see("Fictional admin record");
  await page.locator(".reports select").selectOption("usage");
  await see("57");
  revoked = true;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await see("Report access has changed.");
  assert.doesNotMatch(await page.locator("body").innerText(), /Fictional admin record|2026-01-01/);
  assert.deepEqual(errors,[]);
  console.log("Portal fixtures passed: isolation, keyboard, expiry, widget, explicit publication and embed.");
} finally {
  await browser?.close();
  await server.close();
}
