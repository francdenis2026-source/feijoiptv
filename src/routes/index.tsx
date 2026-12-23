import { createFileRoute } from "@tanstack/react-router";

/**
 * Rota raiz: uma página em branco, sem conteúdo.
 *
 * O fundo usa o token semântico `bg-background` (branco no tema claro,
 * escuro no tema escuro) em vez de uma cor fixa, para continuar em branco
 * whatever o tema ativo.
 */
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Página em Branco" },
      {
        name: "description",
        content:
          "Uma página em branco, sem conteúdo. Pronta para receber o que você quiser construir.",
      },
      { property: "og:title", content: "Página em Branco" },
      {
        property: "og:description",
        content:
          "Uma página em branco, sem conteúdo. Pronta para receber o que você quiser construir.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <div className="min-h-screen bg-background" aria-label="Página em branco" />;
}
