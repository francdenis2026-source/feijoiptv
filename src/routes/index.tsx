import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

// O player usa tela, som e memória do aparelho: só existe no navegador.
const App = lazy(() => import("@/player/App"));
const descricao = "TV e rádio abertas em um só lugar. Feito em Feijó, no Acre, por Franc D'nis.";

export const Route = createFileRoute("/")({
  ssr: false,
  component: () => (
    <Suspense fallback={null}>
      <App />
    </Suspense>
  ),
  head: () => ({
    meta: [{ title: "FeijoFlix" }, { name: "description", content: descricao }],
  }),
});
