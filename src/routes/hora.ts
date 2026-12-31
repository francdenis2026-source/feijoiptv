import { createFileRoute } from "@tanstack/react-router";

/** A hora certa do servidor. O relógio do aparelho pode estar errado. */
export const Route = createFileRoute("/hora")({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          { agora: Date.now() },
          // os programas do Windows e do Android leem de fora do site
          { headers: { "cache-control": "no-store", "access-control-allow-origin": "*" } },
        ),
    },
  },
});
