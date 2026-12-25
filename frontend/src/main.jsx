import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import './site.css';
import './support.css';

// Embedded help must never initialize the account client or consume a recovery link.
const help = /^\/(help|widget)\/.+/.test(location.pathname) || location.pathname === "/widget";
const tracking = !help && (location.pathname === "/track" || new URLSearchParams(location.hash.slice(1)).has("track"));
const App = lazy(() => tracking ? import("./pages/Assistant") : help ? import("./pages/Portal") : import("./App"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense fallback={<p role="status">Loading…</p>}><App /></Suspense>
  </StrictMode>,
);
