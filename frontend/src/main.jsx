import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

// Embedded help must never initialize the account client or consume a recovery link.
const help = /^\/(help|widget)(?:\/|$)/.test(location.pathname);
const App = lazy(() => help ? import("./pages/Portal") : import("./App"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense fallback={<p role="status">Loading…</p>}><App /></Suspense>
  </StrictMode>,
);
