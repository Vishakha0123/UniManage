
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "react-hot-toast";
import { MotionConfig } from "framer-motion";

import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";

import "./index.css";
import App from "./App.jsx";
import { ThemeProvider } from "./context/ThemeContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <App />
        <Toaster position="top-right" toastOptions={{style:{background:"var(--app-surface)",color:"var(--app-text)",border:"1px solid var(--app-border)"}}} />
      </MotionConfig>
    </ThemeProvider>
  </StrictMode>
);
