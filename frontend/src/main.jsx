import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import Assistant from "./pages/Assistant";

const slug = location.pathname.match(/^\/help\/([a-z0-9-]+)$/)?.[1];
const tracking = new URLSearchParams(location.hash.slice(1)).get("track");
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {slug || tracking || location.pathname === '/track' ? <Assistant slug={slug} tracking={tracking}/> : <App />}
  </StrictMode>,
);
