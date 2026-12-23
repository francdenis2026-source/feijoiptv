import { createFileRoute } from "@tanstack/react-router";

/* A Difusora Acreana só transmite em http, que o navegador bloqueia dentro de um site https.
   Esta ponte repassa o som dela. O endereço é fixo de propósito: não serve para outros sinais. */
const ORIGEM = "http://midia.ac.gov.br/difusora";

export const Route = createFileRoute("/som/difusora")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const r = await fetch(ORIGEM, { signal: request.signal });
          if (!r.ok || !r.body) return new Response("Sem sinal", { status: 502 });
          return new Response(r.body, {
            headers: {
              "content-type": r.headers.get("content-type") ?? "audio/mpeg",
              "cache-control": "no-store",
            },
          });
        } catch {
          return new Response("Sem sinal", { status: 502 });
        }
      },
    },
  },
});
