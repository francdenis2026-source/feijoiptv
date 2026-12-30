/* Entrada do programa para Windows. O player e o painel são os mesmos do site. */
import "../src/styles.css";
import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";

const Tela = location.pathname.startsWith("/painel")
  ? lazy(() => import("../src/player/painel/Painel"))
  : lazy(() => import("../src/player/App"));

createRoot(document.getElementById("raiz")!).render(
  <Suspense fallback={null}>
    <Tela />
  </Suspense>,
);
