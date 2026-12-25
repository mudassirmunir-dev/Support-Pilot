// Explicit local-only browser check. Uses the published supportpilot workspace.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

assert.equal(process.env.SUPPORTPILOT_LIVE,"fictional");
const base = "http://localhost:5173";
const inbox = "http://127.0.0.1:56324/api/v1";
const owner = JSON.parse(readFileSync(0, "utf8"));
const email = "visitor-" + randomUUID() + "@example.com";
const browser = await chromium.launch({channel:"chrome"});
const recordVideo = process.env.PILOT_RECORD === "1" ? {dir:"data/runtime/pilot/video"} : undefined;
try {
  const page = await browser.newPage({viewport:{width:390,height:844}, reducedMotion:"reduce", recordVideo});
  page.setDefaultTimeout(90000);
  await page.goto(base);
  await page.locator(".launcher").click();
  const pilot = page.frameLocator('iframe[title="Ask Pilot"]');
  async function ask(question) {
    await pilot.getByLabel("Policy question").fill(question);
    await pilot.getByRole("button",{name:"Send", exact:true}).click();
  }
  await ask("How many questions can I ask on the Free plan?");
  await pilot.locator(".citation summary").click();
  await pilot.getByText(/100 questions per workspace/).last().waitFor();
  const link = await pilot.getByText(/Read cited PDF/).getAttribute("href");
  assert.equal(link,"/pilot/SupportPilot-pricing.pdf#page=1");
  assert.match((await page.request.get(base+link)).headers()["content-type"],/pdf/);
  await ask("How fast is your guaranteed support response time?");
  const last = pilot.locator("article").filter({hasText:"guaranteed support response time"});
  await last.getByText("Open a ticket",{exact:true}).click();
  assert.equal(await last.locator(".citation").count(),0);
  await last.getByLabel("Email for tracking").fill(email);
  await last.getByText("Confirm ticket").click();
  const receipt = last.getByText(/created. Check your email/);
  const reference = (await receipt.innerText()).split(" ")[1];
  assert.match(reference,/^[a-f0-9-]{36}$/);
  console.log("Mobile homepage, citation, PDF, escalation and ticket passed");
  await pilot.getByText("Close chat").click();
  await page.locator(".launcher").waitFor();

  if (recordVideo) {
    await page.close();
    await page.video().saveAs("data/runtime/pilot/ask-pilot.webm");
  }
  const staff = await browser.newPage();
  await staff.goto(base);
  await staff.getByRole("button",{name:"Sign in",exact:true}).first().click();
  await staff.getByLabel("Email").fill(owner.email);
  await staff.getByLabel("Password").fill(owner.password);
  await staff.getByRole("button",{name:"Sign in",exact:true}).click();
  await staff.locator(".workspace-open").filter({hasText:"SupportPilot"}).click();
  await staff.locator('.jump a[href="#tickets"]').click();
  const ticket = staff.locator("#tickets article").filter({hasText:reference});
  const reply = "Your request was received. We have no published response deadline.";
  await ticket.getByLabel("Reply to customer").fill(reply);
  await ticket.getByText("Reply and resolve").click();
  await ticket.getByText(reply,{exact:true}).waitFor();
  console.log("Owner reply saved");
  let token;
  for (let i=0;i<45 && !token;i++) {
    const list = await (await fetch(inbox+"/messages")).json();
    const mail = list.messages.find(m=>m.To[0].Address===email && m.Subject.includes("resolved"));
    if (mail) {
      const body = await (await fetch(inbox+"/message/"+mail.ID)).json();
      token = body.Text.match(/#track=([a-f0-9.-]+)/)?.[1];
    } else await new Promise(resolve=>setTimeout(resolve,1000));
  }
  assert.ok(token);
  const tracking = await browser.newPage();
  await tracking.goto(base+"/#track="+token);
  await tracking.getByText(reply,{exact:false}).waitFor();
  await tracking.reload();
  await tracking.getByText(reply,{exact:false}).waitFor();
  await tracking.getByText("Close private view").click();
  await tracking.waitForURL(base+"/");
  console.log("Local mail, private reply, reload and close passed");
} finally {
  await browser.close();
}
