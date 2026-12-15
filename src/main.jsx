import React from "react";
import { createRoot } from "react-dom/client";
import "./save-guard.js";
import "./editor-apple.css";
import "./editor-carousel.css";
import "./veneta-banners.css";
import "./pdp-gallery-modal.css";
import App from "./App.jsx";
import PdpGalleryModalHost from "./PdpGalleryModal.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
    <PdpGalleryModalHost />
  </React.StrictMode>
);
