import { useEffect, useRef, useState } from "react";

export const pilotSlug = import.meta.env.VITE_PILOT_SLUG || "supportpilot";

// Use the same guest-only iframe and origin handshake as an external business.
export default function SitePilot() {
  const [opened, setOpened] = useState(false);
  const frame = useRef(null);
  const launcher = useRef(null);
  useEffect(() => {
    function receive(event) {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data === "supportpilot:ready")
        event.source.postMessage("supportpilot:init", location.origin);
      if (event.data === "supportpilot:close") {
        setOpened(false);
        launcher.current?.focus();
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  useEffect(() => {
    if (!opened) return;
    const prior = document.activeElement;
    function close(e) {
      if (e.key === "Escape") setOpened(false);
    }
    frame.current?.focus();
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
      prior?.focus();
    };
  }, [opened]);
  if (import.meta.env.VITE_PUBLIC_HELP === "false" || import.meta.env.VITE_WIDGET === "false") return null;
  return <div className="site-pilot">
    <button className="button primary" ref={launcher} hidden={opened} style={opened ? {display:"none"} : undefined}
      aria-expanded={opened} onClick={() => setOpened(true)}>✦ Ask Pilot</button>
    {opened && <iframe ref={frame} title="Ask Pilot" referrerPolicy="no-referrer"
      src={"/widget/" + encodeURIComponent(pilotSlug) + "?open=1#" + encodeURIComponent(location.origin)} />}
  </div>;
}
