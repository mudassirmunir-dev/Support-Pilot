(() => {
  const script = document.currentScript;
  const slug = script.dataset.slug;
  if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(slug) || location.origin === "null") return;
  const url = new URL("/widget/" + slug, script.src);
  url.hash = encodeURIComponent(location.origin);
  function mount() {
    const frame = document.createElement("iframe");
    frame.title = "Customer support";
    frame.referrerPolicy = "no-referrer";
    frame.style.cssText = "position:fixed;bottom:12px;right:12px;border:0;border-radius:18px;z-index:2147483646";
    function resize(open) {
      frame.style.width = open ? "min(408px,calc(100vw - 24px))" : "156px";
      frame.style.height = open ? "min(670px,calc(100dvh - 24px))" : "76px";
      frame.style.boxShadow = open ? "0 12px 54px #00143a30" : "none";
    }
    resize(false);
    window.addEventListener("message", event => {
      if (event.source !== frame.contentWindow || event.origin !== url.origin) return;
      if (event.data === "supportpilot:ready")
        frame.contentWindow.postMessage("supportpilot:init", url.origin);
      if (event.data === "supportpilot:open") resize(true);
      if (event.data === "supportpilot:close") resize(false);
    });
    frame.src = url.href;
    document.body.append(frame);
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, {once:true});
})();
