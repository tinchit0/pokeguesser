import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { watchForServiceWorkerUpdates } from "./lib/swUpdate";
import "./index.css";

watchForServiceWorkerUpdates();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
