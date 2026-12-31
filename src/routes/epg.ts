import { createFileRoute } from "@tanstack/react-router";
import { carregar } from "../player/epg-fonte";
import { carregarGlobo } from "../player/epg-globo";

export const Route = createFileRoute("/epg")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const canal = new URL(request.url).searchParams.get("canal");
          const guia = canal ? await carregarGlobo(canal) : await carregar();
          return Response.json(guia, {
            headers: {
              "cache-control": "public, max-age=120, s-maxage=300",
              // dado público: o aplicativo da TV lê de fora do site
              "access-control-allow-origin": "*",
            },
          });
        } catch {
          return Response.json(
            { erro: "Programação indisponível" },
            { status: 503, headers: { "cache-control": "no-store" } },
          );
        }
      },
    },
  },
});
