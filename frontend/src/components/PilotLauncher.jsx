import { useEffect, useRef, useState } from "react";
import { Icon } from "./Brand";

const configured = import.meta.env.VITE_PILOT_SLUG || "supportpilot";
export const pilotSlug = /^[a-z0-9][a-z0-9-]{1,62}$/.test(configured) ? configured : "supportpilot";
export const supportUrl = "/help/" + pilotSlug;

export default function PilotLauncher({ control }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const last = useRef(null);
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "/widget.js";
    script.dataset.slug = pilotSlug;
    script.dataset.launcher = "site";
    let timeout;
    let ready = false;
    let pending = false;
    function show() {
      pending = false;
      script.dispatchEvent(new Event("launch"));
    }
    function fallback() {
      setFailed(true);
      control.current = () => location.assign(supportUrl);
    }
    function launch() {
      last.current = document.activeElement;
      clearTimeout(timeout);
      timeout = setTimeout(fallback, 8000);
      if (ready) show();
      else pending = true;
    }
    control.current = launch;
    script.onload = () => {
      ready = true;
      if (pending) show();
    };
    script.onerror = fallback;
    script.addEventListener("opened", () => {
      clearTimeout(timeout);
      setOpen(true);
    });
    script.addEventListener("closed", () => {
      setOpen(false);
      const trigger = last.current;
      last.current = null;
      if (trigger) requestAnimationFrame(() => trigger.focus());
    });
    document.body.append(script);
    return () => {
      clearTimeout(timeout);
      script.dispatchEvent(new Event("dispose"));
      script.remove();
      control.current = null;
    };
  }, [control]);
  return <button className="launcher button primary" aria-expanded={open} hidden={open}
    onClick={() => failed ? location.assign(supportUrl) : control.current()}>
    <Icon name="chat" />{failed ? "Open support" : "Ask Pilot"}
  </button>;
}
