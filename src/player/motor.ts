/* Motor de reprodução. Escolhe sozinho: AVPlay (Samsung), ExoPlayer (app Android) ou hls.js/<video> (web e LG). */
import type HlsTipo from "hls.js";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ligarIdiomas, SEM_IDIOMAS, type Idiomas } from "./idiomas";
import { DIRETOS, SITIO } from "./sitio";
import { ligarFaixasTizen } from "./tizen-faixas";
import { enviarCast, fonteTv, type ControleTv } from "./transmissao";
import type { Canal } from "./tipos";

export type Estado =
  "parado" | "carregando" | "tocando" | "pausado" | "erro" | "fim" | "bloqueado" | "externo";
export interface Info {
  motivo?: string;
  denovo?: boolean;
  url?: string;
}
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Encaixe = "contain" | "cover" | "fill";

let palco: HTMLElement | null = null;
let video: HTMLVideoElement | null = null;
let envio: ControleTv | null = null;
let pedidoTv = false;
let relogioTv: ReturnType<typeof setInterval> | undefined;
function encerrarTv() {
  clearInterval(relogioTv);
  const controle = envio;
  envio = null;
  controle?.parar();
}

let hls: HlsTipo | null = null;
let tsPlayer: ReturnType<typeof import("mpegts.js").default.createPlayer> | null = null;
let quadro: HTMLIFrameElement | null = null;
let vigia: ReturnType<typeof setTimeout> | undefined;
let tentativas = 0;
let vez = 0; // cada troca de canal ganha um número; respostas atrasadas de canais antigos são ignoradas
let desde = 0;
let ajuste: Encaixe = "contain";
let filtro = "none";
let qualidade = "auto";
let caixa: Area | null = null;
type VideoApple = HTMLVideoElement & {
  webkitPresentationMode?: string;
  webkitSupportsPresentationMode?: (m: string) => boolean;
  webkitSetPresentationMode?: (m: string) => void;
};
const modoApple = (v: VideoApple) =>
  !!v.webkitSetPresentationMode && !!v.webkitSupportsPresentationMode?.("picture-in-picture");
let ctx: AudioContext | null = null;
let analisador: AnalyserNode | null = null;
let espectro = new Uint8Array(0);
let gesto = false;
let tizenAV = false;
let nativo: Window["EnviraNativo"];
let pronto = false;
let medido: HTMLVideoElement | null = null;
let lido = 0;
let volume = 1;
let idiomas: Idiomas = SEM_IDIOMAS;
let linguas: Pick<ReturnType<typeof ligarIdiomas>, "desligar" | "audio" | "legenda"> | null = null;
let mudo = false;

const ouvintes = new Set<() => void>();
interface Foto {
  naTv: boolean;
  estado: Estado;
  altura: number;
  denovo: boolean;
  /** Já tentou várias vezes: o canal está mesmo fora do ar. */
  caido: boolean;
  volume: number;
  mudo: boolean;
  idiomas: Idiomas;
}
let foto: Foto = {
  naTv: false,
  estado: "parado",
  altura: 0,
  denovo: false,
  caido: false,
  volume: 1,
  mudo: false,
  idiomas,
};

function publicar(denovo = false) {
  foto = {
    naTv: !!envio,
    estado: Motor.estado,
    altura: Motor.altura,
    denovo,
    caido: denovo && tentativas > 3,
    volume,
    mudo,
    idiomas,
  };
  ouvintes.forEach((f) => f());
}
function dizer(e: Estado, i: Info = {}) {
  Motor.estado = e;
  publicar(!!i.denovo);
  Motor.aviso(e, i);
}
const limparVigia = () => clearTimeout(vigia);
function vigiar(ms: number) {
  limparVigia();
  const v = vez;
  vigia = setTimeout(() => v === vez && falhou("Sem resposta do sinal."), ms);
}
function falhou(motivo: string) {
  limparVigia();
  const c = Motor.atual;
  if (!c) return;
  desmontar();
  /* canal ao vivo cai e volta: segue tentando, sem perguntar nada, até voltar ou a pessoa trocar */
  if (aoVivo(c) || tentativas < 2) {
    const espera = ESPERAS[Math.min(tentativas, ESPERAS.length - 1)]!;
    tentativas++;
    const v = vez;
    clearTimeout(religar);
    religar = setTimeout(() => {
      religar = undefined;
      if (v === vez) abrir(c);
    }, espera);
    dizer("carregando", { denovo: true });
    return;
  }
  dizer("erro", { motivo });
}
const ESPERAS = [1200, 3000, 6000, 10000, 15000];
const aoVivo = (c: Canal) => c.tipo === "tv" || c.tipo === "radio";
let religar: ReturnType<typeof setTimeout> | undefined;
/* a internet do aparelho voltou: não espera a próxima tentativa */
window.addEventListener("online", () => {
  if (!religar || !Motor.atual) return;
  clearTimeout(religar);
  religar = undefined;
  abrir(Motor.atual);
});
function contarIdiomas(i: Idiomas) {
  idiomas = i;
  publicar(foto.denovo);
}
/** A TV liga o protetor de tela quando ninguém mexe no controle, mesmo com o canal tocando. */
function protetorDeTela(ligado: boolean) {
  try {
    window.webapis?.appcommon?.setScreenSaver(ligado ? 1 : 0);
  } catch {
    /* TV sem esse ajuste */
  }
}
function desmontar() {
  limparVigia();
  analisador = null;
  linguas?.desligar();
  linguas = null;
  tsPlayer?.destroy();
  tsPlayer = null;
  hls?.destroy();
  hls = null;
  if (video) {
    const v = video;
    video = null;
    v.pause();
    v.removeAttribute("src");
    v.load();
    v.remove();
  }
  quadro?.remove();
  quadro = null;
  nativo?.parar();
  if (tizenAV) {
    try {
      window.webapis.avplay.stop();
      window.webapis.avplay.close();
    } catch {
      /* já estava parado */
    }
  }
}
function abrir(c: Canal) {
  if (c.tipo === "youtube") return abrirYoutube(c);
  vigiar(25000);
  if (nativo)
    return nativo.tocar(new URL(c.url, location.origin).href, c.tipo, Math.round(desde * 1000));
  if (tizenAV) return abrirTizen(c);
  if (location.protocol === "https:" && c.url.startsWith("http:")) {
    limparVigia();
    return dizer("erro", {
      motivo: "Este sinal usa http, e o navegador não o abre dentro de um site seguro.",
    });
  }
  void abrirWeb(c, true);
}

/* ---------- Web ---------- */
async function abrirWeb(c: Canal, comCors: boolean) {
  const meu = vez;
  const v = document.createElement("video");
  const ehHls =
    /m3u8?(\?|$|;)|\/hls\/|manifest/i.test(c.url) && !/\.(mp4|mp3|aac)(\?|$)/i.test(c.url);
  video = v;
  v.setAttribute("playsinline", "");
  v.autoplay = true;
  v.volume = volume;
  v.muted = mudo;
  v.style.objectFit = ajuste;
  v.style.filter = filtro;
  const vale = () => meu === vez && video === v;
  const quando = (n: string, f: () => void) => v.addEventListener(n, () => vale() && f());
  quando("playing", () => {
    limparVigia();
    tentativas = 0;
    ligarAnalisador(v);
    dizer("tocando");
  });
  quando("pause", () => !v.ended && dizer("pausado"));
  quando("waiting", () => {
    if (Motor.estado !== "tocando") return;
    Motor.medida.travadas++;
    dizer("carregando");
    vigiar(20000);
  });
  quando("ended", () => (aoVivo(c) ? falhou("O sinal caiu.") : dizer("fim")));
  quando("resize", () => {
    Motor.altura = v.videoHeight;
    publicar();
  });
  quando("timeupdate", () => {
    Motor.pos = v.currentTime;
    Motor.dur = isFinite(v.duration) ? v.duration : 0;
  });
  quando("loadedmetadata", () => {
    if (desde > 0 && c.tipo === "filme") v.currentTime = desde;
  });
  quando("error", () => {
    if (hls) return;
    if (comCors && !ehHls) {
      v.remove();
      video = null;
      void abrirWeb(c, false);
    } else falhou("O sinal não abriu.");
  });
  palco?.appendChild(v);
  if (c.url.startsWith("/api/sinal/")) {
    try {
      const { default: mpegts } = await import("mpegts.js");
      if (!vale()) return;
      if (!mpegts.isSupported()) {
        falhou("Este navegador não oferece suporte à reprodução MPEG-TS.");
        return;
      }
      const p = mpegts.createPlayer(
        { type: "mpegts", isLive: true, url: new URL(c.url, location.origin).href },
        { enableStashBuffer: true },
      );
      tsPlayer = p;
      p.on(mpegts.Events.ERROR, () => {
        if (vale()) falhou("O sinal não respondeu ou não pôde ser decodificado.");
      });
      p.attachMediaElement(v);
      p.load();
      const play = p.play();
      if (play)
        void play.catch(() => {
          if (vale()) dizer("bloqueado");
        });
    } catch {
      if (vale()) falhou("Não foi possível iniciar o reprodutor MPEG-TS.");
    }
    return;
  }
  if (ehHls) {
    const { default: Hls } = await import("hls.js");
    if (!vale()) return;
    if (Hls.isSupported()) {
      const h = new Hls({
        maxBufferLength: 30,
        backBufferLength: 30,
        capLevelToPlayerSize: false,
        renderTextTracksNatively: false,
        /* abre com uma imagem mais leve, já baixando o primeiro trecho, e sobe conforme a internet */
        startFragPrefetch: true,
        abrEwmaDefaultEstimate: 1_500_000,
      });
      hls = h;
      if (palco) {
        const l = ligarIdiomas(h, v, palco, c, contarIdiomas);
        linguas = l;
        l.ouvir(Hls.Events);
      }
      let recuperou = false;
      h.on(Hls.Events.FRAG_LOADED, (_, d) => {
        Motor.medida.bytes += d.frag.stats.loaded;
      });
      h.on(Hls.Events.MANIFEST_PARSED, () => {
        /* no automático, mexer na qualidade aqui faria baixar o começo duas vezes */
        if (qualidade !== "auto") aplicarQualidade();
        partir(v);
      });
      h.on(Hls.Events.ERROR, (_, d) => {
        if (!vale() || !d.fatal) return;
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR && !recuperou) {
          recuperou = true;
          h.recoverMediaError();
        } else
          falhou(
            d.response?.code
              ? `A emissora respondeu com erro ${d.response.code}.`
              : "O sinal não respondeu.",
          );
      });
      h.loadSource(c.url);
      h.attachMedia(v);
      return;
    }
  }
  if (!ehHls && comCors && c.tipo === "radio") v.crossOrigin = "anonymous";
  v.src = DIRETOS[c.url] ?? c.url;
  partir(v);
}
function partir(v: HTMLVideoElement) {
  v.play()?.catch((e: Error) => {
    if (video === v && e.name === "NotAllowedError") {
      limparVigia();
      dizer("bloqueado");
    }
  });
}
function ligarAnalisador(v: HTMLVideoElement) {
  if (!gesto || analisador || Motor.atual?.tipo !== "radio" || !(hls || v.crossOrigin)) return;
  try {
    const x = (ctx ??= new AudioContext());
    const liga = () => {
      if (video !== v || analisador || x.state !== "running") return;
      const a = x.createAnalyser();
      a.fftSize = 256;
      a.smoothingTimeConstant = 0.8;
      x.createMediaElementSource(v).connect(a);
      a.connect(x.destination);
      analisador = a;
      espectro = new Uint8Array(a.frequencyBinCount);
    };
    if (x.state === "running") liga();
    else void x.resume().then(liga);
  } catch {
    analisador = null;
  }
}

/* ---------- YouTube oficial ---------- */
function abrirYoutube(c: Canal) {
  const m = /(?:v=|youtu\.be\/|live\/)([\w-]{11})/.exec(c.url);
  let u =
    c.url.includes("/embed/") || c.url.startsWith("/")
      ? c.url
      : m
        ? "https://www.youtube.com/embed/" + m[1]
        : "";
  if (!u) return dizer("externo", { url: c.url });
  /* o YouTube só toca dentro de um site: no aplicativo da TV, uma página nossa fica no meio */
  if (SITIO && !nativo) {
    const v = /embed\/([\w-]{11})/.exec(u)?.[1];
    if (!v) return dizer("externo", { url: c.url });
    u = `${SITIO}/tv/clipe.html?v=${v}&list=${/[?&]list=([\w-]+)/.exec(u)?.[1] ?? ""}`;
  } else u += (u.includes("?") ? "&" : "?") + "autoplay=1&rel=0&enablejsapi=1&hl=pt-BR";
  const q = document.createElement("iframe");
  quadro = q;
  /* "*": um endereço que passe por outro site antes de chegar ao YouTube perde a permissão; sem ela o navegador
     não deixa o vídeo começar sozinho, e o botão dele fica atrás da nossa tela */
  q.allow = "autoplay *; encrypted-media *; fullscreen *";
  q.tabIndex = -1;
  q.title = c.nome;
  q.referrerPolicy = "strict-origin-when-cross-origin";
  q.src = u;
  const meu = vez;
  /* o YouTube conta o que está fazendo só depois que alguém avisa que está ouvindo */
  let falou = false;
  let chama: ReturnType<typeof setInterval> | undefined;
  const ouvir = (e: MessageEvent) => {
    if (meu !== vez) return largar();
    if (e.source !== q.contentWindow || typeof e.data !== "string") return;
    let s: unknown;
    try {
      const d = JSON.parse(e.data) as { event?: string; info?: { playerState?: number } | null };
      /* antes disso, ele ignora a ordem de tocar */
      if (d.event === "onReady") comandoYt("playVideo");
      s = d.info?.playerState;
    } catch {
      return;
    }
    if (typeof s !== "number") return;
    falou = true;
    if (s === 1) {
      limparVigia();
      if (Motor.estado !== "tocando") dizer("tocando");
    } else if (s === 2 && Motor.estado === "tocando") dizer("pausado");
  };
  const largar = () => {
    clearInterval(chama);
    window.removeEventListener("message", ouvir);
  };
  window.addEventListener("message", ouvir);
  q.onload = () => {
    if (meu !== vez) return largar();
    let n = 0;
    chama = setInterval(() => {
      if (meu !== vez) return largar();
      if (Motor.estado !== "carregando" || ++n > 16) return clearInterval(chama);
      if (falou) comandoYt("playVideo");
      else q.contentWindow?.postMessage('{"event":"listening","id":1,"channel":"widget"}', "*");
    }, 400);
    /* não começou: mostra o nosso botão, que manda tocar. Sem resposta alguma, confia no YouTube. */
    vigia = setTimeout(() => {
      if (meu === vez && Motor.estado === "carregando") dizer(falou ? "bloqueado" : "tocando");
    }, 7000);
  };
  limparVigia();
  palco?.appendChild(q);
}
function comandoYt(func: string, args: unknown[] = []) {
  quadro?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
}

/* ---------- Samsung Tizen ---------- */
function abrirTizen(c: Canal) {
  const a = window.webapis.avplay;
  const meu = vez;
  const vale = () => meu === vez;
  const erro = () => vale() && falhou("O sinal não abriu.");
  try {
    a.open(c.url);
    qualidadeTizen();
    const faixas = palco ? ligarFaixasTizen(a, palco, contarIdiomas) : null;
    linguas = faixas;
    a.setListener({
      onsubtitlechange: (ms: string, texto: string) => vale() && faixas?.falar(+ms, texto),
      onbufferingstart: () => {
        if (!vale()) return;
        dizer("carregando");
        vigiar(20000);
      },
      onbufferingcomplete: () => {
        if (!vale()) return;
        limparVigia();
        dizer("tocando");
      },
      oncurrentplaytime: (t: number) => {
        if (!vale()) return;
        Motor.pos = t / 1000;
        if (Motor.estado === "carregando") {
          limparVigia();
          dizer("tocando");
        }
      },
      onstreamcompleted: () => vale() && dizer("fim"),
      onerror: erro,
    });
    retanguloTizen();
    a.prepareAsync(() => {
      if (!vale()) return;
      try {
        const d = a.getDuration();
        Motor.dur = d > 0 && c.tipo === "filme" ? d / 1000 : 0;
        for (const s of a.getCurrentStreamInfo())
          if (s.type === "VIDEO") Motor.altura = +JSON.parse(s.extra_info).Height || 0;
      } catch {
        /* a TV não informou os detalhes */
      }
      const toca = () => {
        if (!vale()) return;
        a.play();
        faixas?.ler();
        limparVigia();
        tentativas = 0;
        dizer("tocando");
      };
      if (desde > 5) a.seekTo(desde * 1000, toca, toca);
      else toca();
    }, erro);
  } catch {
    erro();
  }
}
function retanguloTizen() {
  try {
    const k = 1920 / window.innerWidth;
    const r = caixa ?? { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
    const a = window.webapis.avplay;
    a.setDisplayRect(
      Math.round(r.x * k),
      Math.round(r.y * k),
      Math.round(r.w * k),
      Math.round(r.h * k),
    );
    a.setDisplayMethod(
      ajuste === "fill"
        ? "PLAYER_DISPLAY_MODE_FULL_SCREEN"
        : ajuste === "cover"
          ? "PLAYER_DISPLAY_MODE_AUTO_ASPECT_RATIO"
          : "PLAYER_DISPLAY_MODE_LETTER_BOX",
    );
  } catch {
    /* sem vídeo aberto */
  }
}
/** Só vale entre abrir o endereço e preparar o vídeo; por isso cada canal novo passa por aqui. */
function qualidadeTizen() {
  if (qualidade === "auto") return;
  try {
    window.webapis.avplay.setStreamingProperty(
      "ADAPTIVE_INFO",
      qualidade === "economia"
        ? "STARTBITRATE=LOWEST|SKIPBITRATE=LOWEST"
        : "STARTBITRATE=HIGHEST|SKIPBITRATE=HIGHEST",
    );
  } catch {
    /* a TV escolhe sozinha */
  }
}
function aplicarQualidade() {
  if (!hls) return;
  const l = hls.levels;
  let k = -1;
  if (qualidade === "maxima") k = l.length - 1;
  if (qualidade === "economia" && l.length) {
    const alt = (i: number) => l[i]?.height || 0;
    k = 0;
    l.forEach((_, i) => {
      if ((alt(i) <= 480 && alt(i) >= alt(k)) || alt(k) > 480) k = i;
    });
  }
  hls.currentLevel = k;
}

const quentes = new Set<string>();
/** Deixa a conexão com a emissora pronta enquanto a pessoa ainda escolhe. */
export function aquecer(c: Canal) {
  if (!Motor.web() || c.tipo === "youtube" || !c.url.startsWith("https:")) return;
  const { origin } = new URL(c.url);
  if (quentes.has(origin)) return;
  quentes.add(origin);
  const l = document.createElement("link");
  l.rel = "preconnect";
  l.href = origin;
  l.crossOrigin = "anonymous";
  document.head.append(l);
}

export const Motor = {
  estado: "parado" as Estado,
  atual: null as Canal | null,
  pos: 0,
  dur: 0,
  altura: 0,
  /** Dados baixados e travadas desde o último sinal de vida. */
  medida: { bytes: 0, travadas: 0 },
  /** Rádio e filme sem HLS: o navegador diz quantos bytes já decodificou. */
  medir() {
    if (hls || !video) return;
    const v = video as HTMLVideoElement & {
      webkitAudioDecodedByteCount?: number;
      webkitVideoDecodedByteCount?: number;
    };
    const total = (v.webkitAudioDecodedByteCount ?? 0) + (v.webkitVideoDecodedByteCount ?? 0);
    if (v === medido && total > lido) Motor.medida.bytes += total - lido;
    else if (v !== medido) Motor.medida.bytes += total;
    medido = v;
    lido = total;
  },
  /** A tela troca esta função para reagir às mudanças. */
  aviso: (_e: Estado, _i: Info): void => {},
  web: () => !nativo && !tizenAV,
  /** Para o painel saber que o canal caiu, mesmo com o player ainda tentando. */
  semSinal: () => foto.caido,
  iniciar(el: HTMLElement) {
    palco = el;
    if (pronto) return;
    pronto = true;
    nativo = window.EnviraNativo;
    tizenAV = !!window.webapis?.avplay;
    if (tizenAV) {
      const o = document.createElement("object");
      o.type = "application/avplayer";
      o.style.cssText = "width:100%;height:100%";
      el.appendChild(o);
    }
    for (const n of ["keydown", "pointerdown", "touchstart"])
      window.addEventListener(
        n,
        () => {
          gesto = true;
          if (ctx?.state === "suspended") void ctx.resume();
        },
        true,
      );
    if (Motor.web()) setTimeout(() => void import("hls.js").catch(() => {}), 2500);
    window.Motor = Motor; // o app Android chama Motor.evento
  },
  naTv: () => !!envio,
  /** O seletor nativo (AirPlay/Remote Playback) controla o próprio elemento de vídeo. */
  seletorTv() {
    const v = video as (HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void }) | null;
    if (!v || !Motor.atual || !fonteTv(Motor.atual) || v.disableRemotePlayback) return null;
    if (v.webkitShowPlaybackTargetPicker) return () => v.webkitShowPlaybackTargetPicker!();
    if (v.remote?.prompt && !/Electron|; wv\)/.test(navigator.userAgent))
      return () => v.remote.prompt();
    return null;
  },
  async transmitir(c: Canal) {
    if (envio || pedidoTv || c !== Motor.atual) return;
    let meu = vez;
    const valido = () => meu === vez && c === Motor.atual;
    pedidoTv = true;
    try {
      const controle = await enviarCast(
        c,
        Motor.pos,
        valido,
        (pausado) => {
          if (envio && valido()) dizer(pausado ? "pausado" : "tocando");
        },
        (fim) => {
          if (!envio || !valido()) return;
          if (fim && c.tipo === "filme") {
            encerrarTv();
            dizer("fim");
          } else Motor.voltarDaTv();
        },
      );
      if (!controle || !valido()) return controle?.parar();
      // O vídeo local só é desligado depois de a TV aceitar o pedido. Invalida as tentativas do HLS.
      clearTimeout(religar);
      religar = undefined;
      meu = ++vez;
      desmontar();
      envio = controle;
      Motor.altura = 0;
      relogioTv = setInterval(() => {
        if (envio && c.tipo === "filme") Motor.pos = envio.posicao();
      }, 500);
      dizer("tocando");
    } finally {
      pedidoTv = false;
    }
  },
  voltarDaTv() {
    if (envio && Motor.atual)
      Motor.tocar(Motor.atual, Motor.atual.tipo === "filme" ? envio.posicao() : 0);
  },
  tocar(c: Canal, de = 0) {
    vez++;
    encerrarTv();
    clearTimeout(religar);
    religar = undefined;
    desmontar();
    Motor.atual = c;
    Motor.pos = Motor.dur = Motor.altura = 0;
    desde = de;
    tentativas = 0;
    protetorDeTela(false);
    dizer("carregando");
    abrir(c);
  },
  parar() {
    vez++;
    encerrarTv();
    clearTimeout(religar);
    religar = undefined;
    Motor.atual = null;
    desmontar();
    protetorDeTela(true);
    dizer("parado");
  },
  alternar() {
    if (!Motor.atual) return;
    if (envio) return envio.alternar();
    if (Motor.estado === "erro") return Motor.tocar(Motor.atual);
    const toca = Motor.estado === "tocando" || Motor.estado === "carregando";
    if (quadro) {
      comandoYt(toca ? "pauseVideo" : "playVideo");
      dizer(toca ? "pausado" : "tocando");
    } else if (nativo) {
      if (toca) nativo.pausar();
      else nativo.continuar();
    } else if (tizenAV) {
      try {
        if (toca) window.webapis.avplay.pause();
        else window.webapis.avplay.play();
        dizer(toca ? "pausado" : "tocando");
      } catch {
        /* ainda abrindo */
      }
    } else if (video) {
      if (video.paused) partir(video);
      else video.pause();
    }
  },
  irPara(alvo: number) {
    if (!Motor.dur) return;
    const t = Math.max(0, Math.min(Motor.dur - 1, alvo));
    Motor.pos = t;
    if (envio) return envio.buscar(t);
    if (nativo) nativo.buscar(Math.round(t * 1000));
    else if (tizenAV) {
      try {
        window.webapis.avplay.seekTo(t * 1000);
      } catch {
        /* ainda abrindo */
      }
    } else if (video) video.currentTime = t;
  },
  buscar: (delta: number) => Motor.irPara(Motor.pos + delta),
  /** null ocupa a tela toda. */
  area(r: Area | null) {
    caixa = r;
    if (!palco) return;
    const s = palco.style;
    s.left = r ? r.x + "px" : "0";
    s.top = r ? r.y + "px" : "0";
    s.width = r ? r.w + "px" : "100%";
    s.height = r ? r.h + "px" : "100%";
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (nativo)
      nativo.area(
        ...(r ? ([r.x / W, r.y / H, r.w / W, r.h / H] as const) : ([0, 0, 1, 1] as const)),
      );
    if (tizenAV) retanguloTizen();
  },
  podeSobrepor: () =>
    !envio &&
    Motor.atual?.tipo !== "radio" &&
    (!!window.FeijoJanela ||
      (!!video && (!!document.pictureInPictureEnabled || modoApple(video as VideoApple)))),
  /** A janelinha do próprio aparelho: fica por cima dos outros aplicativos e segue tocando. */
  async sobrepor() {
    const v = video as VideoApple | null;
    if (!v) throw new Error("sem vídeo");
    if (document.pictureInPictureElement) return void (await document.exitPictureInPicture());
    /* no iPhone o caminho garantido é o da Apple */
    if (modoApple(v)) {
      if (v.readyState < 1) throw new Error("o vídeo ainda não abriu");
      const dentro = v.webkitPresentationMode === "picture-in-picture";
      return v.webkitSetPresentationMode!(dentro ? "inline" : "picture-in-picture");
    }
    await v.requestPictureInPicture();
  },
  volume(v: number, m = false) {
    volume = Math.max(0, Math.min(1, v));
    mudo = m;
    envio?.volume(volume, mudo);
    if (video) {
      video.volume = volume;
      video.muted = mudo;
    }
    if (quadro) {
      comandoYt("setVolume", [Math.round(volume * 100)]);
      comandoYt(mudo ? "mute" : "unMute");
    }
    publicar();
  },
  audio: (id: string) => linguas?.audio(id),
  legenda: (id: string) => linguas?.legenda(id),
  ajuste(a: Encaixe) {
    ajuste = a;
    if (video) video.style.objectFit = a;
    nativo?.ajuste(a);
    if (tizenAV) retanguloTizen();
  },
  filtro(f: string) {
    filtro = f;
    if (video) video.style.filter = f;
  },
  qualidade(q: string) {
    if (q === qualidade) return;
    qualidade = q;
    aplicarQualidade();
    nativo?.qualidade(q); // na TV Samsung vale a partir do próximo canal
  },
  /** Espectro real do áudio quando o navegador deixa; senão a animação usa um ritmo próprio. */
  espectro() {
    if (!analisador || Motor.estado !== "tocando") return null;
    analisador.getByteFrequencyData(espectro);
    return espectro;
  },
  evento(
    e: Estado | "tempo",
    i: { pos?: number; dur?: number; altura?: number; motivo?: string } = {},
  ) {
    if (!Motor.atual || quadro) return;
    if (e === "tempo") {
      Motor.pos = i.pos ?? 0;
      Motor.dur = Motor.atual.tipo === "filme" ? (i.dur ?? 0) : 0;
      if (i.altura && i.altura !== Motor.altura) {
        Motor.altura = i.altura;
        publicar();
      }
      return;
    }
    if (e === "erro" || (e === "fim" && aoVivo(Motor.atual)))
      return falhou(i.motivo || "O sinal não abriu.");
    if (e === "tocando") {
      limparVigia();
      tentativas = 0;
    }
    if (e === "carregando") vigiar(25000);
    dizer(e);
  },
  suspender() {
    if (!tizenAV) return;
    try {
      window.webapis.avplay.suspend();
    } catch {
      /* nada tocando */
    }
  },
  restaurar() {
    if (!tizenAV || !Motor.atual || quadro) return;
    try {
      window.webapis.avplay.restore();
    } catch {
      Motor.tocar(Motor.atual, Motor.dur ? Motor.pos : 0); // a TV descartou o vídeo: abre de novo
    }
  },
};

export const ouvirMotor = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};
export const useMotor = () =>
  useSyncExternalStore(
    ouvirMotor,
    () => foto,
    () => foto,
  );

/** O que dizer enquanto o canal abre. Depois de um tempo, avisa que a demora é do canal. */
export function useRecado() {
  const { estado, denovo, caido } = useMotor();
  const [demora, setDemora] = useState(false);
  useEffect(() => {
    setDemora(false);
    if (estado !== "carregando") return;
    const t = setTimeout(() => setDemora(true), 8000);
    return () => clearTimeout(t);
  }, [estado]);
  if (caido) return "O canal está fora do ar. Aguarde, vamos continuar tentando.";
  if (denovo) return "Reconectando. Aguarde…";
  return demora ? "Quase lá. Aguarde…" : "Sintonizando…";
}
