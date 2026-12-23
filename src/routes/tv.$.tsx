import { createFileRoute, redirect } from "@tanstack/react-router";

// Endereços da versão antiga (/tv/index.html, /tv/painel.html) e ícones já instalados no celular.
export const Route = createFileRoute("/tv/$")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: params._splat?.startsWith("painel") ? "/painel" : "/", replace: true });
  },
});
