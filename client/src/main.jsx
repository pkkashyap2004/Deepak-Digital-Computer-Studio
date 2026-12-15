import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import StorePage from "./pages/StorePage.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";

createRoot(document.getElementById("root")).render(
  <ErrorBoundary><BrowserRouter><StorePage /></BrowserRouter></ErrorBoundary>
);
