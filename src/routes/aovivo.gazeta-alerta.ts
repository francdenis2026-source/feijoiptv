import { createFileRoute } from "@tanstack/react-router";
import { levar } from "../player/gazeta";

export const Route = createFileRoute("/aovivo/gazeta-alerta")({
  server: { handlers: { GET: ({ request }) => levar(request, true) } },
});
