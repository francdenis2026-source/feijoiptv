import type { Canal, Catalogo } from "./tipos";

// Atualização da lista Brasil, verificada por manifestos HLS.
const ADICIONAR = [
  "elephants-dream",
  "1001-noites",
  "agrocanal",
  "agromais",
  "arte-1",
  "axn",
  "band-sports",
  "bandnews",
  "canal-do-boi",
  "canal-futura",
  "canal-sete",
  "classique-tv",
  "cnn-brasil",
  "comedy-central-brasil",
  "cultura-para",
  "elemental-channel",
  "fish-tv",
  "gospel-cartoon",
  "gospel-movie-tv",
  "history",
  "jovem-pan-news",
  "l-ke",
  "loading",
  "maisum",
  "nickelodeon",
  "nickonline-bob-esponja",
  "nickonline-hd",
  "nova-era-tv",
  "novo-tempo",
  "primer-tv",
  "recordtv-sao-paulo",
  "rede-cnt-rio-de-janeiro",
  "rede-familia",
  "rede-sbc",
  "rede-tv",
  "rede-vida",
  "rit-tv",
  "sbt-nacional",
  "sbt-nova-mutum",
  "sesc-tv",
  "slime",
  "sony-channel",
  "sony-movies",
  "telecine-cult",
  "telecine-fun",
  "telecine-premium",
  "telecine-touch",
  "times-brasil",
  "tooncast-brasil",
  "tv-alianca-catarinense",
  "tv-alternativa",
  "tv-bahia",
  "tv-cajui-web",
  "tv-clube",
  "tv-gazeta",
  "tv-globo-sao-paulo",
  "tv-grande-natal",
  "tv-justica",
  "tv-maanaim",
  "tv-marajoara",
  "tv-mega-brejo",
  "tv-parana-turismo",
  "tv-ra-tim-bum",
  "tv-senado",
  "tv-series-1-as-panteras",
  "tv-vicosa",
  "woohoo",
  "xsports",
] as const;
const REMOVER = [
  {
    id: "adesso-tv",
    url: "https://cdn.jmvstream.com/w/LVW-9715/LVW9715_12B26T62tm/playlist.m3u8",
  },
  {
    id: "canal-25-jundiai",
    url: "https://stream01.msolutionbrasil.com.br/hls/canal25/live.m3u8",
  },
  {
    id: "fonte-tv",
    url: "https://59fb88a1b1108.streamlock.net/fonte/_definst_/fontetv/chunklist_w1224511652.m3u8",
  },
] as const;

const nomeNormalizado = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Preserva canais personalizados e sinais que foram alterados pelo administrador. */
export function aplicarAtualizacaoCanais(destino: Catalogo, modelo: Catalogo) {
  let removidos = 0;
  let adicionados = 0;
  destino.canais = destino.canais.filter((c) => {
    const remover =
      !c.fonteEditada && c.tipo === "tv" && REMOVER.some((r) => r.id === c.id && r.url === c.url);
    if (remover) removidos++;
    return !remover;
  });
  let numero = Math.max(0, ...destino.canais.map((c) => c.numero));
  const ids = new Set(destino.canais.map((c) => c.id));
  const nomes = new Set(
    destino.canais.filter((c) => c.tipo === "tv").map((c) => nomeNormalizado(c.nome)),
  );
  const urls = new Set(destino.canais.map((c) => c.url));
  for (const id of ADICIONAR) {
    if (destino.removidos?.includes(id)) continue;
    const c = modelo.canais.find((x) => x.id === id);
    if (!c || ids.has(c.id) || nomes.has(nomeNormalizado(c.nome)) || urls.has(c.url)) continue;
    if (
      destino.canais.some(
        (x) => x.tipo === c.tipo && nomeNormalizado(x.nome) === nomeNormalizado(c.nome),
      )
    )
      continue;
    if (!destino.categorias.some((x) => x.id === c.cat)) continue;
    const novo: Canal = { ...c, numero: ++numero };
    destino.canais.push(novo);
    ids.add(novo.id);
    nomes.add(nomeNormalizado(novo.nome));
    urls.add(novo.url);
    adicionados++;
  }
  return { adicionados, removidos };
}
