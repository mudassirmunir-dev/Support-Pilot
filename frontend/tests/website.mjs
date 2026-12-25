import { chromium } from "playwright-core";
import { createServer } from "vite";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const api = "http://127.0.0.1:8000";
const server = await createServer({
  server:{host:"127.0.0.1",port:5198,hmr:false},
  define:{
    "import.meta.env.VITE_API_URL":JSON.stringify(api),
    "import.meta.env.VITE_PUBLIC_HELP":JSON.stringify("true"),
    "import.meta.env.VITE_WIDGET":JSON.stringify("true"),
    "import.meta.env.VITE_PILOT_SLUG":JSON.stringify("supportpilot"),
  },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const output = process.env.UI_SCREENSHOTS;
if (output) await mkdir(output,{recursive:true});
const browser = await chromium.launch({channel:"chrome"});
const errors = [];
const paths = ["","product","solutions","how-it-works","pricing","faq","about","contact","privacy","terms","acceptable-use"];
async function visit(width, record = false) {
  const viewport = {width,height:width > 1000 ? 920 : 844};
  const context = await browser.newContext({viewport, reducedMotion:record?"no-preference":"reduce",
    ...(record ? {recordVideo:{dir:output,size:viewport}} : {})});
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror",err=>errors.push(err.message));
  await page.route("**/src/api/auth.js*",route=>route.fulfill({contentType:"text/javascript",
    body:"export async function readSession(){return null} export function onSessionChange(){return ()=>{}} export function signIn(){} export function signUp(){} export function signOut(){}"}));
  let sessions = 0;
  await page.route(api+"/**",route=>{
    const request = route.request();
    const url = new URL(request.url());
    if (request.headers().authorization) errors.push("Unexpected member authorization");
    if (url.pathname === "/plans") return route.fulfill({json:{plans:{
      free:{documents:5,monthly_requests:100},pro:{documents:100,monthly_requests:5000}},billing:"disabled"}});
    if (url.pathname === "/help/supportpilot/sessions") {
      sessions++;
      assert.equal(url.searchParams.get("parent_origin"), new URL(base).origin);
      return route.fulfill({json:{name:"SupportPilot",official:true,assistant_name:"Pilot",personality:"friendly",
        greeting:"What would you like to know?",token:"fixture",escalation:true}});
    }
    if (url.pathname === "/help/supportpilot/chat") {
      assert.equal(request.postDataJSON().token,"fixture");
      return route.fulfill({json:{message_id:"q",mode:"excerpt",text:"Free includes 100 requests per UTC calendar month.",
        sources:[{page:1,excerpt:"The Free plan allows 100 questions per workspace per month."}]}});
    }
    errors.push(url.pathname);
    return route.abort();
  });
  await page.goto(base);
  await page.locator(".flight").waitFor();
  const contrast = await page.locator(".flight .primary").evaluate(button => {
    const brightness = color => color.match(/\d+/g).slice(0,3).map(Number).reduce((sum, n, i) => {
      const v = n / 255;
      return sum + [0.2126,0.7152,0.0722][i] * (v <= .04045 ? v / 12.92 : ((v+.055)/1.055)**2.4);
    },0);
    const style = getComputedStyle(button);
    return (brightness(style.color)+.05)/(brightness(style.backgroundColor)+.05);
  });
  assert(contrast >= 4.5);
  const fit = async () => {
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url()+" overflows "+width);
    assert.equal(await page.locator("h1").count(),1);
    assert.equal(await page.locator("iframe").count(),1);
  };
  if (record) {
    await page.addStyleTag({content:'body:before{content:"SUPPORTPILOT   /   FICTIONAL DEMO   /   SIMULATED API";display:block;background:#101010;color:white;text-align:center;font:600 11px system-ui;padding:7px}'});
    await page.mouse.move(width*.8,260);
    await page.waitForTimeout(1200);
    await page.screenshot({path:output+"/website-"+width+".jpg",quality:83});
    await page.locator(".demo").scrollIntoViewIfNeeded();
    await page.waitForTimeout(2100);
    await page.evaluate(()=>window.scrollTo(0,0));
  } else {
    await page.locator("iframe").waitFor({state:"attached"});
    assert.equal(await page.locator(".pilot-mark").evaluate(el=>getComputedStyle(el).animationName),"none");
    if (width <= 980) {
      await page.getByText("Menu",{exact:true}).press("Enter");
      await page.locator("#links a").first().press("Escape");
      assert(await page.locator(".menu-toggle").evaluate(el=>el===document.activeElement));
    }
    for (const path of paths) {
      await page.locator('footer a[href="/'+path+'"]').click();
      await page.waitForURL(base+path);
      if (path==="pricing") await page.getByText("5,000",{exact:true}).waitFor();
      if (["privacy","acceptable-use","pricing"].includes(path)) {
        const href = await page.locator("main a[download]").getAttribute("href");
        const file = await page.request.get(base + href.slice(1));
        assert.equal((await file.body()).subarray(0,5).toString(),"%PDF-");
      }
      await fit();
    }
    await page.goBack();
    await page.waitForURL(base+"terms");
    await page.reload();
    await page.getByRole("heading",{name:"Terms",exact:true}).waitFor();
    await page.locator('footer a[href="/"]').click();
  }
  await page.locator(".flight").getByText("Ask Pilot").press("Enter");
  const widget = page.frameLocator("iframe");
  const question = widget.getByLabel("Policy question");
  await question.fill("How many questions can I ask on Free?");
  await question.press("Enter");
  await widget.locator(".citation summary").press("Enter");
  await widget.getByText("The Free plan allows 100 questions per workspace per month.").waitFor();
  if (record) await page.waitForTimeout(1600);
  await question.press("Escape");
  await page.locator(".launcher").waitFor();
  await page.locator('footer a[href="/pricing"]').click();
  await page.locator(".launcher").click();
  await widget.getByText("The Free plan allows 100 questions per workspace per month.").waitFor();
  assert.equal(await widget.getByText(/Read cited PDF/).getAttribute("href"),"/pilot/SupportPilot-pricing.pdf#page=1");
  assert.equal(sessions,1);
  if (record) await page.waitForTimeout(1300);
  else {
    await page.goto(base+"unknown");
    await page.getByText(/404 ·/).waitFor();
    await page.getByText("return home").click();
    await page.locator(".flight").waitFor();
  }
  const video = page.video();
  await context.close();
  if (video) {
    await video.saveAs(output+"/website-"+width+".webm");
    await video.delete();
  }
  console.log("Website verified at",width,record?"recorded":"reduced motion");
}
try {
  for (const width of [320,390,768,1440]) await visit(width);
  if (output && process.env.RECORD_SITE) for (const width of [390,1440]) await visit(width,true);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await server.close();
}
