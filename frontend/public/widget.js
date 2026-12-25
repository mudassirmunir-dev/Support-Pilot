(() => {
  const script = document.currentScript;
  const slug = script.dataset.slug;
  if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(slug) || location.origin === "null") return;
  const url = new URL("/widget/" + slug, script.src);
  url.hash = encodeURIComponent(location.origin);
  function mount() {
    if (!script.isConnected) return;
    const managed = script.dataset.launcher === "site" && url.origin === location.origin;
    const frame = document.createElement("iframe");
    frame.title = managed ? "Ask Pilot" : "Customer support";
    frame.referrerPolicy = "no-referrer";
    frame.style.cssText = "position:fixed;bottom:12px;right:12px;border:0;border-radius:18px;z-index:2147483646";
    function resize(open) {
      frame.style.width = open ? "min(408px,calc(100vw - 24px))" : "156px";
      frame.style.height = open ? "min(670px,calc(100dvh - 24px))" : "76px";
      frame.style.boxShadow = open ? "0 12px 54px #00143a30" : "none";
    }
    resize(false);
    let ready = false;
    let pending = false;
    function launch() {
      if (!managed) return;
      if (!ready) { pending = true; return; }
      pending = false;
      frame.hidden = false;
      resize(true);
      frame.contentWindow.postMessage("supportpilot:launch", url.origin);
    }
    function receive(event) {
      if (event.source !== frame.contentWindow || event.origin !== url.origin) return;
      if (event.data === "supportpilot:ready") {
        ready = true;
        frame.contentWindow.postMessage("supportpilot:init", url.origin);
        if (pending) launch();
      }
      if (event.data === "supportpilot:open") {
        resize(true);
        if (managed) script.dispatchEvent(new Event("opened"));
      }
      if (event.data === "supportpilot:close") {
        resize(false);
        if (managed) {
          frame.hidden = true;
          script.dispatchEvent(new Event("closed"));
        }
      }
    }
    frame.hidden = managed;
    window.addEventListener("message", receive);
    script.addEventListener("launch", launch);
    script.addEventListener("dispose", () => {
      window.removeEventListener("message", receive);
      frame.remove();
    }, {once:true});
    frame.src = url.href;
    document.body.append(frame);
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, {once:true});
})();
