import type { Canal } from "./tipos";

// Fontes públicas do IPTV-Org com vídeo e CORS conferidos em 30/12/2026.
export const CANAIS_BR_NOVOS: Canal[] = [
  {
    "id": "iptvorg-fonte-tv",
    "numero": 1375,
    "nome": "Fonte TV",
    "cat": "religiosos",
    "tipo": "tv",
    "regiao": "BR",
    "url": "https://59fb88a1b1108.streamlock.net/fonte/_definst_/fontetv/chunklist_w1224511652.m3u8",
    "em": 1798675200000
  },
  {
    "id": "iptvorg-kpoptv-play",
    "numero": 1376,
    "nome": "KpopTV Play",
    "cat": "musica",
    "tipo": "tv",
    "regiao": "BR",
    "url": "https://live.kpoptv.top/cdn/index.m3u8",
    "em": 1798675200000
  },
  {
    "id": "tcl-spark-tv-luz-amor",
    "numero": 1378,
    "nome": "Spark TV Luz & Amor",
    "cat": "filmes",
    "tipo": "tv",
    "regiao": "BR",
    "url": "https://candlelightmedia-sparklightlove-3-br.tcl.wurl.tv/playlist.m3u8",
    "desc": "Fonte FAST listada para TCL Channel. Idioma e disponibilidade podem variar."
  },
  {
    "id": "tcl-masterchef-brasil",
    "numero": 1379,
    "nome": "MasterChef Brasil",
    "cat": "variedades",
    "tipo": "tv",
    "regiao": "BR",
    "url": "https://amg00627-banijay-amg00627c9-tcl-us-3379.playouts.now.amagi.tv/playlist.m3u8",
    "desc": "Fonte FAST listada para TCL Channel. Idioma e disponibilidade podem variar."
  },
  {
    "id": "tcl-mav-tv-brasil",
    "numero": 1380,
    "nome": "MAV TV Brasil",
    "cat": "esportes",
    "tipo": "tv",
    "regiao": "BR",
    "url": "https://amg16379-sports7-amg16379c2-tcl-us-4436.playouts.now.amagi.tv/playlist.m3u8",
    "desc": "Fonte FAST listada para TCL Channel. Idioma e disponibilidade podem variar."
  }
];
