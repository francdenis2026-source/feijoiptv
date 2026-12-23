/* A TV Gazeta, afiliada da Record em Rio Branco, transmite pelo canal oficial dela no YouTube
   e abre um endereço novo a cada programa. Aqui se escolhe qual deles o player deve abrir. */
const LISTA = "UULV5R9fUkH1iru752mgABqpGw";

/** O Gazeta Alerta vai ao ar às 11h45 no Acre (16h45 UTC). Uma transmissão sem nenhuma
    visualização ainda está agendada: só o Alerta vale assim, e só perto do horário,
    senão o player mostraria uma contagem regressiva. */
export function escolher(feed: string, agora: Date, soAlerta: boolean): string | null {
  const minuto = agora.getUTCHours() * 60 + agora.getUTCMinutes();
  const naHora = minuto >= 16 * 60 + 40 && minuto < 19 * 60;
  const itens = feed
    .split("<entry>")
    .slice(1)
    .map((e) => ({
      id: /<yt:videoId>([\w-]{11})</.exec(e)?.[1] ?? "",
      alerta: /<title>[^<]*gazeta alerta/i.test(e),
      vista: !/views="0"/.test(e),
      em: /<published>([^<]+)/.exec(e)?.[1] ?? "",
    }))
    .filter((x) => x.id);
  const alerta = itens.find((x) => x.alerta && (x.vista || naHora));
  if (soAlerta || (naHora && alerta)) return alerta?.id ?? null;
  const vistas = itens.filter((x) => x.vista).sort((a, b) => b.em.localeCompare(a.em));
  return vistas[0]?.id ?? null;
}

/* o YouTube às vezes recusa a lista: tenta de novo e, por fim, usa a última que veio */
let ultima = "";
async function lerLista(): Promise<string> {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch("https://www.youtube.com/feeds/videos.xml?playlist_id=" + LISTA, {
        signal: AbortSignal.timeout(3000),
      });
      const t = r.ok ? await r.text() : "";
      if (t.includes("<entry>")) return (ultima = t);
    } catch {
      /* próxima tentativa */
    }
  }
  return ultima;
}

/** Leva ao player oficial do YouTube, já na transmissão certa. */
export async function levar(request: Request, soAlerta: boolean): Promise<Response> {
  const id = escolher(await lerLista(), new Date(), soAlerta);
  const u = new URL("https://www.youtube.com/embed/" + (id ?? "videoseries"));
  if (!id) u.searchParams.set("list", LISTA);
  const pedido = new URL(request.url).searchParams;
  for (const k of ["autoplay", "rel", "enablejsapi", "hl"]) {
    const v = pedido.get(k);
    if (v) u.searchParams.set(k, v);
  }
  return new Response(null, {
    status: 302,
    headers: { location: u.href, "cache-control": "no-store" },
  });
}
