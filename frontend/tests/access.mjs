import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5193, hmr: false },
  define: {
    "import.meta.env.VITE_REPORTS": JSON.stringify("false"),
    "import.meta.env.VITE_PUBLIC_HELP": JSON.stringify("true"),
    "import.meta.env.VITE_API_URL": JSON.stringify("http://127.0.0.1:8000"),
    "import.meta.env.VITE_MEMBERS": JSON.stringify("true"),
    "import.meta.env.VITE_UPDATES": JSON.stringify("true"),
  },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: {width:390, height:844} });
  const base = server.resolvedUrls.local[0];
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(12000);
  page.setDefaultNavigationTimeout(45000);
  await page.route("**/src/api/auth.js*", route => route.fulfill({
    contentType:"text/javascript", body: `
    const user = id => id ? {user:{id,email:id+"@example.test"},access_token:id} : null;
    let current = user(sessionStorage.getItem("who"));
    export async function readSession(){return current}
    export function onSessionChange(fn){
      window.authEvent=(id,event)=>{sessionStorage.setItem("who",id); current=user(id);fn(current,event)};
      return ()=>{};
    }
    export async function signOut(){window.authEvent("","SIGNED_OUT")}
    export async function signIn({email}){window.authEvent(email.split("@")[0],"SIGNED_IN")}
    export async function signUp(){return {session:null}}
    export async function resend(){}
    export async function recover(){}
    export async function updateAccount(data){window.changed=Object.keys(data)[0]}
    `
  }));
  let revoked = false, expired = false, invited = true, accepted = false;
  const ticket = {id:"42",message_id:"m",question:"Gift return",status:"Resolved",reply:"Bring your receipt.",events:[]};
  const doc = {id:"p",filename:"returns.pdf",status:"indexed"};
  let documents = [doc];
  await page.route("http://127.0.0.1:8000/**", route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const owner = req.headers().authorization === "Bearer owner";
    const send = (json,status=200)=>route.fulfill({json,status});
    if (expired) return send({detail:"Expired"},401);
    if (path.startsWith("/invitations/")) {
      const token = req.postDataJSON().token;
      if(token === "old") return send({detail:"Expired invitation"},410);
      if(owner) return send({detail:"Wrong account"},403);
      if(path.endsWith("/accept")) accepted=true;
      return send({workspace_name:"North Store",workspace_id:"north"});
    }
    if (path === "/workspaces") return send([
      ...(!revoked && (accepted || owner) ? [{id:"north",name:"North Store", role:owner?"owner":"customer"}] : []),
      {id:"south",name:"South Store",role:"customer"}
    ]);
    if (revoked && path.startsWith("/workspaces/north/")) return send({detail:"Removed"},403);
    if(path.endsWith("/chat")) return send([{message_id:"m",question:"Gift return",text:"Bring a receipt.",sources:[]}]);
    if(path.endsWith("/tickets")) return send([ticket]);
    if(path.endsWith("/events")){
      const data=req.postDataJSON();
      ticket.events.push({...data,id:"e",author_role:"customer",created_at:"2026-01-01T10:00:00Z"});
      ticket.status="Open";
      return send(ticket);
    }
    if(owner && path.endsWith("/assistant")) {
      if(req.method()==="GET") return send({});
      assert.deepEqual(req.postDataJSON().documents,["p"]);
      return send({ok:true});
    }
    if(owner && path.endsWith("/members")) return send(invited?[{id:"i",email:"guest@example.test",status:"pending"}]:[]);
    if(owner && path.endsWith("/invitations")) {invited=true;return send({token:"fictional"});}
    if(owner && path.endsWith("/revoke")) {invited=false;return send({});}
    if(owner && path.endsWith("/documents")) return send(documents);
    if (owner && path.endsWith("/documents/p") && req.method() === "PUT") {
      documents = [{ ...doc, id: "p2" }];
      return send(documents[0]);
    }
    if (owner && path.endsWith("/documents/p2") && req.method() === "DELETE") {
      documents = [];
      return send({removed:true});
    }
    errors.push(path);
    return send({},404);
  });
  const see = text=>page.getByText(text,{exact:true}).first().waitFor();
  const click = name=>page.getByRole("button",{name,exact:true}).first().click();
  const account = id=>page.evaluate(id=>window.authEvent(id,"SIGNED_IN"),id);
  const shot = async name=>{
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if (!process.env.ACCESS_SHOTS) return;
    await mkdir(process.env.ACCESS_SHOTS,{recursive:true});
    await page.screenshot({path:process.env.ACCESS_SHOTS+"/"+name+".png",fullPage:true,
      style:'body::before{content:"FICTIONAL ACCOUNTS  /  SIMULATED API";display:block;text-align:center;color:white;background:#0047ab;padding:8px;font:600 12px system-ui}'});
  };
  await page.goto(base+"#invite=fictional");
  await click("Create customer account");
  await page.getByLabel("Email").fill("guest@example.test");
  await page.getByLabel("Password").fill("fictional-only");
  await click("Create account");
  await click("Resend confirmation");
  await see("Confirmation sent. Check your inbox.");
  await account("guest");
  await see("North Store");
  await shot("invitation");
  await click("Accept invitation");
  await see("Gift return");
  await page.getByRole("searchbox",{name:"Search chat history"}).fill("missing");
  await see("No matching conversations.");
  await page.getByRole("searchbox",{name:"Search chat history"}).fill("");
  await page.locator('.jump a[href="#tickets"]').click();
  await page.locator(".tickets summary").press("Enter");
  await page.getByLabel("Message",{exact:true}).fill("I found the order number.");
  await click("Send and reopen");
  await see("Open");
  await page.getByLabel("Ticket status").selectOption("Resolved");
  await see("No resolved tickets.");
  await page.getByLabel("Ticket status").selectOption("All");
  await page.reload();
  await see("I found the order number.");
  await shot("customer");
  await click("Profile");
  await page.getByLabel("Display name").fill("Sample customer");
  await click("Save profile");
  await see("Profile saved.");
  await click("Back to workspaces");
  await see("Open");
  revoked=true;
  await click("Refresh");
  await see("South Store");
  assert.equal(await page.locator("#chat").count(),0);
  revoked=false;
  await account("owner");
  await page.setViewportSize({width:1280,height:900});
  await page.getByText("North Store",{exact:true}).first().click();
  await page.locator('.jump a[href="#members"]').click();
  assert.equal(await page.getByText("Invite customer").count(),0);
  await see("Revoke");
  await shot("members");
  page.on("dialog",dialog=>dialog.accept());
  await click("Revoke");
  await see("No customers with workspace access.");
  await page.locator('.jump a[href="#setup"]').click();
  await page.getByLabel("Public address", {exact:false}).fill("north");
  await page.getByRole("checkbox",{name:"returns.pdf"}).check();
  await click("Publish selected policies");
  await see("Published. Only selected policies are public.");
  await click("Unpublish");
  await see("Unpublished. Guest sessions ended.");
  await page.locator('.jump a[href="#policies"]').click();
  await page.getByLabel("Replace returns.pdf").setInputFiles("../data/samples/north/policy.pdf");
  await see("Version p2");
  await click("Delete policy");
  await see("No policies uploaded yet.");
  await page.locator('.jump a[href="#tickets"]').click();
  await page.locator(".tickets").waitFor();
  expired=true;
  await page.locator(".tickets").getByText("Refresh").click();
  await see("Session expired. Sign in again to continue.");
  expired=false;
  await click("Forgot password?");
  await page.getByLabel("Email").fill("guest@example.test");
  await click("Send reset link");
  await see("If an account exists, check your email for a password reset link.");
  await page.evaluate(()=>window.authEvent("guest","PASSWORD_RECOVERY"));
  await page.getByLabel("New password").fill("fictional-password");
  await click("Update password");
  await see("Password updated. You can return to your workspaces.");
  await click("Back to workspaces");
  await page.locator('.jump a[href="#chat"]').click();
  await page.locator("#chat").waitFor();
  assert.equal(await page.evaluate(()=>window.changed),"password");
  await page.goto(base+"#invite=old");
  await page.getByText(/Expired invitation/).waitFor();
  assert.deepEqual(errors,[]);
  console.log("Access suite passed with fictional identities and simulated endpoints.");
} finally {
  await browser?.close();
  await server.close();
}
