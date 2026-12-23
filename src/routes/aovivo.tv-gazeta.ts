import { createFileRoute } from "@tanstack/react-router";
import { levar } from "../player/gazeta";

export const Route = createFileRoute("/aovivo/tv-gazeta")({
  server: { handlers: { GET: ({ request }) => levar(request, false) } },
});
