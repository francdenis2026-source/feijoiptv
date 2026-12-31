import type { Guia, Programa } from "./epg-core";

// Identificadores de programação publicados pelo iptv-org/epg.
// Não são endereços de vídeo. A grade da rede pode diferir da afiliada local.
export const GLOBO_GUIAS: Readonly<Record<string, string>> = {
  "rede-globo-oficial": "6120663",
  "globonews-oficial": "7339101",
  "globoplay-novelas-oficial": "7339091",
  "futura-oficial": "7420604",
  "mago-bis": "7339140",
  "mago-combate": "8310612",
  "mago-ge-tv": "11134179",
  "mago-gloob": "7339146",
  "mago-gloobinho": "7339323",
  "mago-gnt": "7339128",
  "mago-megapix": "7339152",
  "mago-modo-viagem": "7339135",
  "mago-multishow": "7339131",
  "mago-receitas-fast": "11134191",
};

type Entrada = {
  name?: unknown;
  metadata?: unknown;
  startTime?: unknown;
  endTime?: unknown;
};

export function programasGlobo(entradas: unknown): Programa[] {
  if (!Array.isArray(entradas)) return [];
  return (entradas as Entrada[]).flatMap((e) => {
    if (!e || typeof e.name !== "string" || typeof e.startTime !== "number" ||
        typeof e.endTime !== "number" || !Number.isFinite(e.startTime) ||
        !Number.isFinite(e.endTime) || e.endTime <= e.startTime) return [];
    const nome = e.name.trim();
    const detalhe = typeof e.metadata === "string" ? e.metadata.trim() : "";
    const titulo = (detalhe && detalhe !== nome ? nome + " · " + detalhe : nome).slice(0, 240);
    if (!titulo) return [];
    return [{ titulo, inicio: e.startTime * 1000, fim: e.endTime * 1000 }];
  }).sort((a, b) => a.inicio - b.inicio);
}

function dataBrasil(instante: number): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(instante);
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)!.value;
  return [parte("year"), parte("month"), parte("day")].join("-");
}

const cache = new Map<string, Guia>();
const pedidos = new Map<string, Promise<Guia>>();
export async function carregarGlobo(canal: string): Promise<Guia> {
  const mediaId = Object.hasOwn(GLOBO_GUIAS, canal) ? GLOBO_GUIAS[canal] : undefined;
  if (!mediaId) throw new Error("Canal sem guia Globo");
  const agora = Date.now();
  const anterior = cache.get(canal);
  if (anterior && agora - anterior.atualizado < 10 * 60 * 1000) return anterior;
  const existente = pedidos.get(canal);
  if (existente) return existente;
  const pedido = (async () => {
    const query = "query($mediaId:ID!,$date:Date!){broadcast(mediaId:$mediaId){mediaId epgByDate(date:$date){entries{name metadata startTime endTime}}}}";
    const dias = [dataBrasil(agora), dataBrasil(agora + 86400000)];
    const respostas = await Promise.all(dias.map(async (date) => {
      const url = new URL("https://cloud-jarvis.globo.com/graphql");
      url.search = new URLSearchParams({ query, variables: JSON.stringify({ mediaId, date }) }).toString();
      const resposta = await fetch(url, {
        signal: AbortSignal.timeout(12000),
        headers: {
          accept: "application/json", "x-tenant-id": "globo-play", "x-platform-id": "web",
          "x-device-id": "desktop", "x-client-version": "4.20.0",
        },
      });
      if (!resposta.ok) throw new Error("Guia Globo indisponível");
      const corpo = await resposta.json() as { data?: { broadcast?: { epgByDate?: { entries?: unknown } } } };
      return programasGlobo(corpo.data?.broadcast?.epgByDate?.entries);
    }));
    const vistos = new Set<string>();
    const lista = respostas.flat().filter((p) => {
      const chave = JSON.stringify(p);
      if (vistos.has(chave) || p.fim <= agora || p.inicio >= agora + 8 * 3600000) return false;
      vistos.add(chave);
      return true;
    }).sort((a, b) => a.inicio - b.inicio);
    if (!lista.length) throw new Error("Guia Globo sem programação atual");
    const guia = { atualizado: agora, canais: { [canal]: lista } };
    cache.set(canal, guia);
    return guia;
  })().finally(() => pedidos.delete(canal));
  pedidos.set(canal, pedido);
  return pedido;
}
