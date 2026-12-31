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
    "id": "iptvorg-sbt-nova-mutum",
    "numero": 1377,
    "nome": "SBT Nova Mutum",
    "cat": "regionais",
    "tipo": "tv",
    "regiao": "BR",
    "url": "https://video09.logicahost.com.br/sbtmutum/sbtmutum/playlist.m3u8",
    "em": 1798675200000
  }
];
