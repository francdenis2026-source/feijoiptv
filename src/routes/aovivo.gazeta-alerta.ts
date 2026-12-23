import { createFileRoute } from "@tanstack/react-router";
import { edicaoAtual, LISTA_GAZETA } from "../player/gazeta";

/* A TV Gazeta abre uma transmissão nova no YouTube a cada edição, então o endereço muda todo dia.
   Esta rota leva sempre à edição certa, no player oficial do YouTube. */
export const Route = createFileRoute("/aovivo/gazeta-alerta")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        let id: string | null = null;
        try {
          const r = await fetch(
            "https://www.youtube.com/feeds/videos.xml?playlist_id=" + LISTA_GAZETA,
            { signal: AbortSignal.timeout(6000) },
          );
          if (r.ok) id = edicaoAtual(await r.text(), new Date());
        } catch {
          /* sem a lista, vale a transmissão mais recente da emissora */
        }
        const u = new URL("https://www.youtube.com/embed/" + (id ?? "videoseries"));
        if (!id) u.searchParams.set("list", LISTA_GAZETA);
        for (const k of ["autoplay", "rel", "enablejsapi", "hl"]) {
          const v = new URL(request.url).searchParams.get(k);
          if (v) u.searchParams.set(k, v);
        }
        return new Response(null, {
          status: 302,
          headers: { location: u.href, "cache-control": "no-store" },
        });
      },
    },
  },
});
