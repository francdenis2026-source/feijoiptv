import type { Canal } from "./tipos";

/** A TV busca a mídia por conta própria. Não repassar PIN, URLs privadas nem links do proxy local. */
export function fonteTv(c: Canal) {
  if (c.tipo !== "tv" && c.tipo !== "filme") return null;
  let u: URL;
  try {
    u = new URL(c.url);
  } catch {
    return null;
  }
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.hash ||
    /^(?:localhost|.*\.(?:local|internal|localhost)|\d+\.\d+\.\d+\.\d+|\[.*\])$/i.test(
      u.hostname,
    ) ||
    /\/(?:api|proxy|live\/[^/]+\/[^/]+\/\d+)\b/i.test(u.pathname) ||
    [...u.searchParams.keys()].some((k) =>
      /auth|token|key|pass|user|sign|session|cookie|credential|pin|jwt|^sig$/i.test(k),
    )
  )
    return null;
  const mime = /\.m3u8$|\/hls\//i.test(u.pathname)
    ? "application/x-mpegURL"
    : /\.mp4$/i.test(u.pathname)
      ? "video/mp4"
      : /\.webm$/i.test(u.pathname)
        ? "video/webm"
        : "";
  return mime ? { url: u.href, mime, aoVivo: c.tipo === "tv" } : null;
}

export function guiaEspelho(ua: string, ipad = false) {
  if (/Android/i.test(ua))
    return "Abra os Ajustes rápidos do Android e toque em Transmitir, Smart View ou Espelhar tela. Escolha a TV e volte ao FeijoFlix.";
  if (ipad || /iPhone|iPad|iPod/i.test(ua))
    return "Abra a Central de Controle, toque em Espelhar a Tela e escolha a TV compatível com AirPlay. Depois volte ao FeijoFlix.";
  if (/Windows/i.test(ua))
    return "Pressione Win + K e escolha uma TV compatível com Miracast. Para duplicar a tela, pressione Win + P e escolha Duplicar.";
  if (/Macintosh/i.test(ua))
    return "Na Central de Controle do Mac, escolha Espelhamento de Tela e selecione a TV compatível com AirPlay.";
  return "No Chrome, abra o menu ⋮, escolha Transmitir e selecione a TV. Em Fontes, escolha a guia ou a tela inteira.";
}

type Evento = { sessionState: string };
type Media = {
  playerState: string;
  idleReason?: string;
  getEstimatedTime(): number;
  addUpdateListener(f: (vivo: boolean) => void): void;
  removeUpdateListener(f: (vivo: boolean) => void): void;
  play(r: null, ok: () => void, erro: () => void): void;
  pause(r: null, ok: () => void, erro: () => void): void;
  seek(r: { currentTime: number }, ok: () => void, erro: () => void): void;
};
type Sessao = {
  loadMedia(pedido: object): Promise<unknown>;
  getMediaSession(): Media | null;
  endSession(parar: boolean): void;
  setVolume(v: number): Promise<void>;
  setMute(m: boolean): Promise<void>;
};
type ContextoCast = {
  setOptions(o: object): void;
  requestSession(): Promise<void>;
  getCurrentSession(): Sessao | null;
  addEventListener(n: string, f: (e: Evento) => void): void;
  removeEventListener(n: string, f: (e: Evento) => void): void;
};
type SDK = Window & {
  __onGCastApiAvailable?: (ok: boolean) => void;
  cast?: {
    framework: {
      CastContext: { getInstance(): ContextoCast };
      CastContextEventType: { SESSION_STATE_CHANGED: string };
      SessionState: { SESSION_ENDED: string };
    };
  };
  chrome?: {
    cast?: {
      AutoJoinPolicy: { ORIGIN_SCOPED: string };
      media: {
        DEFAULT_MEDIA_RECEIVER_APP_ID: string;
        MediaInfo: new (url: string, mime: string) => { streamType: string; metadata: object };
        GenericMediaMetadata: new () => { title: string };
        LoadRequest: new (m: object) => { currentTime: number };
        StreamType: { LIVE: string; BUFFERED: string };
      };
    };
  };
};
const w = () => window as SDK;
let sdk: Promise<boolean> | undefined;
function configurar() {
  const api = w().chrome?.cast,
    fw = w().cast?.framework;
  if (!api || !fw) return false;
  fw.CastContext.getInstance().setOptions({
    receiverApplicationId: api.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
    autoJoinPolicy: api.AutoJoinPolicy.ORIGIN_SCOPED,
  });
  return true;
}

export const podeCast = () =>
  location.protocol === "https:" &&
  /Chrome\//.test(navigator.userAgent) &&
  !/Electron|; wv\)|iPad|iPhone/.test(navigator.userAgent);

/** Só pedir o SDK ao abrir o menu, nunca ao entrar no site. */
export function prepararCast() {
  if (sdk) return sdk;
  if (!podeCast()) return Promise.resolve(false);
  sdk = new Promise<boolean>((resolve) => {
    const script = document.createElement("script");
    let concluido = false;
    const fim = (ok: boolean) => {
      if (concluido) return;
      concluido = true;
      clearTimeout(limite);
      if (!ok) script.remove();
      try {
        resolve(ok && configurar());
      } catch {
        resolve(false);
      }
    };
    const limite = setTimeout(() => fim(false), 5500);
    w().__onGCastApiAvailable = fim;
    script.src = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
    script.onerror = () => fim(false);
    if (w().cast && w().chrome?.cast) fim(true);
    else document.head.append(script);
  }).then((ok) => {
    if (!ok) sdk = undefined;
    return ok;
  });
  return sdk;
}

export interface ControleTv {
  parar(): void;
  alternar(): void;
  buscar(t: number): void;
  volume(v: number, mudo: boolean): void;
  posicao(): number;
}
export async function enviarCast(
  c: Canal,
  pos: number,
  valido: () => boolean,
  estado: (pausado: boolean) => void,
  acabou: (fim: boolean) => void,
): Promise<ControleTv | null> {
  const fonte = fonteTv(c),
    fw = w().cast?.framework,
    api = w().chrome?.cast?.media;
  if (!fonte || !fw || !api) throw Error("Não compatível");
  const ctx = fw.CastContext.getInstance();
  if (!ctx.getCurrentSession()) await ctx.requestSession();
  const sessao = ctx.getCurrentSession();
  if (!sessao) throw Error("Sem TV conectada");
  if (!valido()) return null;
  const info = new api.MediaInfo(fonte.url, fonte.mime);
  info.streamType = fonte.aoVivo ? api.StreamType.LIVE : api.StreamType.BUFFERED;
  const meta = new api.GenericMediaMetadata();
  meta.title = c.nome;
  info.metadata = meta;
  const pedido = new api.LoadRequest(info);
  if (!fonte.aoVivo && pos > 0) pedido.currentTime = pos;
  try {
    await sessao.loadMedia(pedido);
  } catch (e) {
    if (!valido()) return null;
    throw e;
  }
  const media = sessao.getMediaSession();
  if (!valido() || !media) {
    sessao.endSession(true);
    if (!valido()) return null;
    throw Error("A TV não abriu o vídeo");
  }
  const evento = fw.CastContextEventType.SESSION_STATE_CHANGED;
  let ativa = true;
  const soltar = () => {
    ativa = false;
    media.removeUpdateListener(atualizar);
    ctx.removeEventListener(evento, mudou);
  };
  const atualizar = (vivo: boolean) => {
    if (!ativa) return;
    if (!vivo || media.playerState === "IDLE") {
      soltar();
      acabou(media.idleReason === "FINISHED");
    } else estado(media.playerState === "PAUSED");
  };
  const mudou = (e: Evento) => {
    if (e.sessionState === fw.SessionState.SESSION_ENDED) atualizar(false);
  };
  ctx.addEventListener(evento, mudou);
  media.addUpdateListener(atualizar);
  const nada = () => {};
  return {
    parar() {
      if (ativa) {
        soltar();
        sessao.endSession(true);
      }
    },
    alternar() {
      if (media.playerState === "PAUSED") media.play(null, nada, nada);
      else media.pause(null, nada, nada);
    },
    buscar: (currentTime) => media.seek({ currentTime }, nada, nada),
    volume: (v, mudo) => {
      void sessao.setVolume(v).catch(nada);
      void sessao.setMute(mudo).catch(nada);
    },
    posicao: () => media.getEstimatedTime(),
  };
}
