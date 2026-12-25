// Run only through tests/backend/local_release.py against its disposable business.
import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";

const slug = process.argv[2];
assert.match(slug, /^browser-[a-f0-9]{32}$/);
const server = await createServer({
  server: { host: "localhost", port: 5173, strictPort: true, hmr: false },
  define: {
    "import.meta.env.VITE_API_URL": JSON.stringify("http://127.0.0.1:8197"),
    "import.meta.env.VITE_PUBLIC_HELP": JSON.stringify("true"),
  },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({channel:"chrome"});
  const page = await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(45000);
  await page.goto("http://localhost:5173/help/" + slug);
  await page.getByLabel("Policy question").fill("When will my order ship?");
  await page.getByRole("button",{name:"Send", exact:true}).click();
  await page.locator(".citation summary").first().click();
  await page.locator(".citation blockquote").filter({hasText:"3 business days"}).first().waitFor();
  assert.doesNotMatch(await page.locator("#chat").innerText(), /\.pdf|Cited version/);
  await page.getByText("Open a ticket",{exact:true}).click();
  await page.getByRole("textbox",{name:"Email for tracking"}).fill("test-guest@example.com");
  await page.getByRole("button",{name:"Confirm ticket"}).click();
  await page.getByText(/created. Check your email/).waitFor();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
} finally {
  await browser?.close();
  await server.close();
}
