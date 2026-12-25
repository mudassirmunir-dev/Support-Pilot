// Run only through tests/backend/local_release.py against its disposable business.
import { readFileSync } from "node:fs";
import { createServer as httpServer } from "node:http";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";

const fixture = JSON.parse(readFileSync(0, "utf8"));
const base = fixture.origin + "/";
assert.ok(["http://localhost:5173/", "http://localhost:5174/"].includes(base));
assert.ok([8197,8198].includes(fixture.apiPort));
const slug = process.argv[2];
assert.match(slug, /^browser-[a-f0-9]{32}$/);
const server = await createServer({
  server: { host: "localhost", port: Number(new URL(base).port), strictPort: true, hmr: false },
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(fixture.url || ""),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(fixture.key || ""),
    "import.meta.env.VITE_API_URL": JSON.stringify("http://127.0.0.1:"+fixture.apiPort),
    "import.meta.env.VITE_PUBLIC_HELP": JSON.stringify("true"),
  },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({channel:"chrome"});

  const reply = "Your order will ship within three business days.";
  if (fixture.tracking) {
    const tracking = await browser.newPage({ viewport: { width: 320, height: 720 } });
    await tracking.goto(base + "#track=" + fixture.tracking);
    await tracking.getByText("Ticket " + fixture.reference + " · Resolved").waitFor();
    assert.equal(tracking.url(), base + "track");
    await tracking.reload();
    await tracking.getByText(reply, { exact: false }).waitFor();
    await tracking.getByText("Close private view").click();
    await tracking.waitForURL(base);
    assert.equal(await tracking.evaluate(() => sessionStorage.getItem("support-track")), null);
  } else {
    const recording = process.env.PILOT_RECORD === "1" ? {dir:"../data/runtime/pilot/video"} : undefined;
    const owner = await browser.newPage({ viewport: { width: 1280, height: 900 }, recordVideo: recording });
    owner.setDefaultTimeout(45000);
    await owner.goto(base);
    await owner.getByRole("button",{name:"Sign in",exact:true}).first().click();
    await owner.getByLabel("Email").fill(fixture.login.email);
    await owner.getByLabel("Password").fill(fixture.login.password);
    await owner.getByRole("button",{name:"Sign in",exact:true}).click();
    await owner.getByText("Browser Store",{exact:true}).click();
    await owner.locator('.jump a[href="#policies"]').click();
    await owner.locator("#policy").setInputFiles("../data/samples/north/policy.pdf");
    await owner.getByText("Upload PDF").click();
    await owner.getByText("policy.pdf uploaded.").waitFor();
    await owner.locator('.jump a[href="#setup"]').click();
    await owner.getByText("Reload settings").waitFor();
    await owner.getByLabel("Public address").fill(slug);
    await owner.getByLabel("Assistant name").fill("Rae");
    await owner.getByLabel("Personality for introductions").selectOption("formal");
    await owner.getByLabel(/Allowed origins/).fill(fixture.origin+",http://127.0.0.1:5198");
    await owner.getByLabel("Make policy.pdf public").check();
    owner.once("dialog", dialog => dialog.accept());
    await owner.getByText("Publish selected policies").click();
    await owner.getByText("Published. Only selected policies are public.").waitFor();
    await owner.reload();
    await owner.locator('.jump a[href="#setup"]').click();
    await owner.getByText("Reload settings").waitFor();
    await owner.getByText("Welcome. Your assistant is Rae.").waitFor();

    for (const port of [5198,5199]) {
      const host = httpServer((_,res) => {
        res.setHeader("Content-Type","text/html");
        res.end('<script async src="'+base+'widget.js" data-slug="'+slug+'"></script>');
      });
      await new Promise(resolve => host.listen(port,"127.0.0.1",resolve));
      const site = await browser.newPage();
      try {
        site.setDefaultTimeout(60000);
        await site.goto("http://127.0.0.1:"+port);
        const frame = site.frameLocator("iframe");
        await frame.getByText("Open chat",{exact:true}).click();
        if (port === 5199) {
          await frame.getByText("Store unavailable").waitFor();
          continue;
        }
        await frame.getByLabel("Policy question").fill("When will my order ship?");
        await frame.getByRole("button",{name:"Send",exact:true}).click();
        await frame.locator(".citation summary").first().click();
        await frame.locator(".citation blockquote").filter({hasText:"3 business days"}).first().waitFor();
        await frame.getByLabel("Policy question").press("Escape");
        await frame.getByText("Open chat",{exact:true}).waitFor();
      } finally {
        await site.close();
        host.close();
      }
    }
    const page = await browser.newPage({viewport:{width:390,height:844}, recordVideo: recording});
    page.setDefaultTimeout(45000);
    await page.goto(base+"help/" + slug);
    await page.getByText("Welcome. Your assistant is Rae.").waitFor();
    await page.getByLabel("Policy question").fill("When will my order ship?");
    await page.getByRole("button",{name:"Send", exact:true}).click();
    await page.locator(".citation summary").first().click();
    await page.locator(".citation blockquote").filter({hasText:"3 business days"}).first().waitFor();
    assert.doesNotMatch(await page.locator("#chat").innerText(), /\.pdf|Cited version/);
    await page.getByText("Open a ticket",{exact:true}).click();
    await page.getByRole("textbox",{name:"Email for tracking"}).fill(fixture.email);
    await page.getByRole("button",{name:"Confirm ticket"}).click();
    await page.getByText(/created. Check your email/).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await owner.locator('.jump a[href="#tickets"]').click();
    await owner.locator("#tickets").getByText("Refresh",{exact:true}).click();
    await owner.getByLabel("Reply to customer").fill(reply);
    await owner.getByText("Reply and resolve").click();
    await owner.getByText(reply,{exact:true}).waitFor();
    if (recording) {
      await page.close();
      await owner.close();
      await page.video().saveAs("../data/runtime/pilot/business-visitor.webm");
      await owner.video().saveAs("../data/runtime/pilot/business-owner.webm");
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
