import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MetalApp } from "@/components/metal-app";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MetalApp />
  </StrictMode>,
);
