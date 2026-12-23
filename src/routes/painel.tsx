import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const Painel = lazy(() => import("@/player/painel/Painel"));

export const Route = createFileRoute("/painel")({
  ssr: false,
  component: () => (
    <Suspense fallback={null}>
      <Painel />
    </Suspense>
  ),
  head: () => ({
    meta: [
      { title: "Painel do administrador | IPTVFeijó" },
      { name: "robots", content: "noindex" },
    ],
  }),
});
