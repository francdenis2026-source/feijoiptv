/* Áudio e legenda. Prefere sempre o português: áudio do canal, depois legenda do canal e,
   se só houver legenda em outra língua, a tradução feita pelo próprio navegador. */
import type HlsTipo from "hls.js";
import { gravar, ler } from "./nucleo";
import type { Canal } from "./tipos";

export interface Faixa {
  id: string;
  nome: string;
}
export interface Idiomas {
  audios: Faixa[];
  audio: string;
  legendas: Faixa[];
  legenda: string;
  /** Situação do tradutor enquanto ele se prepara ou quando falha. */
  recado: string;
}
interface Fala {
  de: number;
  ate: number;
  texto: string;
}
interface Origem {
  id: string;
  nome: string;
  lingua: string;
}
interface Tradutor {
  translate(t: string): Promise<string>;
}
interface FabricaTradutor {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(o: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (m: EventTarget) => void;
  }): Promise<Tradutor>;
}
const fabrica = () => (globalThis as { Translator?: FabricaTradutor }).Translator;

const NENHUM: Idiomas = { audios: [], audio: "", legendas: [], legenda: "nao", recado: "" };
const LINGUAS: Record<string, string> = {
  por: "pt",
  eng: "en",
  spa: "es",
  fra: "fr",
  fre: "fr",
  ita: "it",
  deu: "de",
  ger: "de",
  jpn: "ja",
  ara: "ar",
};
const DA_DESCRICAO: [RegExp, string][] = [
  [/em inglês/i, "en"],
  [/em espanhol/i, "es"],
  [/em francês/i, "fr"],
  [/em italiano/i, "it"],
  [/em alemão/i, "de"],
  [/em japonês/i, "ja"],
];
export const curta = (l = "") => {
  const b = l.toLowerCase().split("-")[0]!;
  return LINGUAS[b] ?? (b.length === 2 ? b : "");
};
export const nomeLingua = (l: string, senao: string) => {
  if (!l) return senao;
  try {
    const n = new Intl.DisplayNames(["pt-BR"], { type: "language" }).of(l) ?? senao;
    return n[0]!.toUpperCase() + n.slice(1);
  } catch {
    return senao;
  }
};
/** O que dizer sobre legenda e áudio antes de abrir o canal. */
export function sobreIdiomas(c: Canal): { selo: string; texto: string } | null {
  const l = c.legendas ?? [];
  const a = c.audios ?? [];
  const nomes = (x: string[]) =>
    new Intl.ListFormat("pt-BR").format(x.map((i) => nomeLingua(i, i).toLowerCase()));
  const traduz = l.length > 0 && !l.includes("pt") && !!fabrica();
  const texto = [
    l.length > 0 &&
      `Legenda em ${nomes(l)}${traduz ? ", com tradução automática para português" : ""}.`,
    a.length > 1 && `Áudio em ${nomes(a)}.`,
  ].filter(Boolean);
  if (!texto.length) return null;
  return {
    selo: l.includes("pt") || traduz ? "PT" : (l[0] ?? "").toUpperCase(),
    texto: texto.join(" "),
  };
}
/** Tira marcações e junta as linhas que o canal manda quebradas. */
export const limpar = (t: string) =>
  t
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const tradutores = new Map<string, Promise<Tradutor>>();
const traduzidas = new Map<string, string>();

/** Cuida de um canal aberto. Devolve os comandos e uma função para desligar. */
export function ligarIdiomas(
  hls: HlsTipo,
  video: HTMLVideoElement,
  palco: HTMLElement,
  canal: Canal,
  publicar: (i: Idiomas) => void,
) {
  let estado = NENHUM;
  let origens: Origem[] = [];
  let falas: Fala[] = [];
  let decidiuAudio = false;
  let decidiuLegenda = false;
  let vivo = true;
  const doCanal = DA_DESCRICAO.find(([r]) => r.test(canal.desc ?? ""))?.[1] ?? "";
  const quadro = document.createElement("div");
  quadro.className = "falas";
  quadro.lang = "pt-BR";
  palco.appendChild(quadro);

  const mudar = (p: Partial<Idiomas>) => {
    if (!vivo) return;
    estado = { ...estado, ...p };
    publicar(estado);
  };
  const origem = () => origens.find((o) => o.id === estado.legenda.replace(/^pt:/, ""));

  /* ---------- tradução ---------- */
  const pegarTradutor = (de: string) => {
    let t = tradutores.get(de);
    if (!t) {
      t = fabrica()!.create({
        sourceLanguage: de,
        targetLanguage: "pt",
        monitor: (m) =>
          m.addEventListener("downloadprogress", (e) => {
            const n = Math.round((e as ProgressEvent).loaded * 100);
            mudar({ recado: n < 100 ? `Baixando o tradutor: ${n}%` : "" });
          }),
      });
      tradutores.set(de, t);
      t.catch(() => tradutores.delete(de));
    }
    return t;
  };
  const traduzir = async (de: string, texto: string) => {
    const k = de + texto;
    if (traduzidas.has(k)) return;
    traduzidas.set(k, "");
    try {
      traduzidas.set(k, await (await pegarTradutor(de)).translate(texto));
    } catch {
      traduzidas.delete(k);
    }
    if (traduzidas.size > 600) traduzidas.delete(traduzidas.keys().next().value!);
  };

  /* ---------- o que aparece na tela ---------- */
  let escrito = "";
  const desenhar = () => {
    const agora = video.currentTime;
    const o = origem();
    let texto = "";
    if (o) {
      falas = falas.filter((f) => f.ate > agora - 5);
      const traduz = estado.legenda.startsWith("pt:");
      const perto = falas.filter((f) => f.ate > agora && f.de < agora + 12);
      if (traduz) for (const f of perto) void traduzir(o.lingua, f.texto);
      texto = perto
        .filter((f) => f.de <= agora)
        .slice(-2)
        .map((f) => (traduz ? traduzidas.get(o.lingua + f.texto) : f.texto))
        .filter(Boolean)
        .join("\n");
    }
    if (texto === escrito) return;
    escrito = texto;
    quadro.replaceChildren();
    if (texto) {
      const s = document.createElement("span");
      s.textContent = texto;
      quadro.appendChild(s);
    }
  };
  const relogio = setInterval(desenhar, 150);

  /* ---------- escolhas ---------- */
  const usarLegenda = (id: string) => {
    const antes = origem()?.id;
    mudar({ legenda: id, recado: "" });
    const o = origem();
    if (o?.id !== antes) falas = [];
    hls.subtitleTrack = o?.id.startsWith("s") ? +o.id.slice(1) : -1;
    if (id.startsWith("pt:") && o) {
      if (!tradutores.has(o.lingua)) mudar({ recado: "Preparando o tradutor" });
      pegarTradutor(o.lingua).then(
        () => mudar({ recado: "" }),
        () => {
          if (estado.legenda !== id) return;
          usarLegenda(o.id);
          mudar({ recado: "A tradução não abriu neste navegador. A legenda original continua." });
        },
      );
    }
    desenhar();
  };
  /** De qual legenda sai a tradução: a do inglês traduz melhor. Sem tradução se já houver em português. */
  const paraTraduzir = () =>
    fabrica() && !origens.some((o) => o.lingua === "pt")
      ? (origens.find((o) => o.lingua === "en") ?? origens.find((o) => o.lingua))
      : undefined;
  const listar = () => {
    const t = paraTraduzir();
    const legendas: Faixa[] = origens.map((o) => ({
      id: o.id,
      nome: nomeLingua(o.lingua, o.nome),
    }));
    if (t) legendas.unshift({ id: "pt:" + t.id, nome: "Português (tradução automática)" });
    mudar({ legendas });
  };
  const decidirLegenda = async () => {
    if (decidiuLegenda || !origens.length) return;
    decidiuLegenda = true;
    const gosto = ler<string>("legenda", "pt");
    const pt = origens.find((o) => o.lingua === "pt");
    const falaPt = hls.audioTracks[hls.audioTrack]?.lang;
    if (gosto === "nao" || !doCanal || curta(falaPt) === "pt") return;
    if (pt) return usarLegenda(pt.id);
    const o = origens.find((x) => x.lingua === "en") ?? origens[0]!;
    if (gosto === "original") return usarLegenda(o.id);
    /* só liga sozinha se o tradutor já estiver no aparelho; baixar depende de um clique */
    const f = fabrica();
    const t = paraTraduzir();
    if (!f || !t) return;
    const a = await f
      .availability({ sourceLanguage: t.lingua, targetLanguage: "pt" })
      .catch(() => "");
    if (vivo && a === "available" && estado.legenda === "nao") usarLegenda("pt:" + t.id);
  };
  const acharLegendas = (l: Origem[]) => {
    origens = l;
    listar();
    void decidirLegenda();
  };
  const usarAudio = (id: string) => {
    hls.audioTrack = +id;
    mudar({ audio: id });
  };

  return {
    desligar() {
      vivo = false;
      clearInterval(relogio);
      quadro.remove();
      publicar(NENHUM);
    },
    ouvir(E: typeof HlsTipo.Events) {
      hls.on(E.AUDIO_TRACKS_UPDATED, (_, d) => {
        const vistas = new Set<string>();
        const audios: Faixa[] = [];
        d.audioTracks.forEach((a, i) => {
          const nome = nomeLingua(curta(a.lang), a.name || `Áudio ${i + 1}`);
          const k = nome + (a.name || "");
          if (vistas.has(k)) return;
          vistas.add(k);
          audios.push({ id: String(i), nome });
        });
        /* nomes repetidos ganham o rótulo do canal para dar para distinguir */
        const nomes = audios.map((x) => x.nome);
        audios.forEach((x) => {
          const r = d.audioTracks[+x.id]?.name;
          if (nomes.filter((n) => n === x.nome).length > 1 && r) x.nome += ` (${r})`;
        });
        mudar({ audios, audio: String(Math.max(0, hls.audioTrack)) });
        if (decidiuAudio || audios.length < 2) return;
        decidiuAudio = true;
        const pt = d.audioTracks.findIndex((a) => curta(a.lang) === "pt");
        if (pt >= 0 && ler<string>("audio", "pt") === "pt") usarAudio(String(pt));
      });
      hls.on(E.AUDIO_TRACK_SWITCHED, (_, d) => mudar({ audio: String(d.id) }));
      hls.on(E.SUBTITLE_TRACKS_UPDATED, (_, d) => {
        if (d.subtitleTracks.length)
          acharLegendas(
            d.subtitleTracks.map((s, i) => ({
              id: "s" + i,
              nome: s.name || "Legenda do canal",
              lingua: curta(s.lang) || doCanal,
            })),
          );
      });
      hls.on(E.NON_NATIVE_TEXT_TRACKS_FOUND, (_, d) => {
        /* legenda embutida no vídeo: só interessa se o canal não mandar uma faixa própria */
        if (hls.subtitleTracks.length) return;
        const novas = d.tracks
          .filter((x) => x.kind === "captions")
          .map((x) => ({ id: x._id ?? "", nome: "Legenda do canal", lingua: doCanal }))
          .filter((x) => x.id && !origens.some((o) => o.id === x.id));
        if (novas.length && !origens.length) acharLegendas(novas.slice(0, 1));
      });
      hls.on(E.CUES_PARSED, (_, d) => {
        const o = origem();
        if (!o || (d.type === "captions" ? d.track !== o.id : !o.id.startsWith("s"))) return;
        for (const c of d.cues as VTTCue[]) {
          const texto = limpar(c.text);
          if (texto && !falas.some((f) => f.de === c.startTime && f.texto === texto))
            falas.push({ de: c.startTime, ate: c.endTime, texto });
        }
        falas.sort((a, b) => a.de - b.de);
      });
    },
    audio(id: string) {
      gravar("audio", curta(hls.audioTracks[+id]?.lang) === "pt" ? "pt" : "original");
      usarAudio(id);
    },
    legenda(id: string) {
      const o = origens.find((x) => x.id === id);
      gravar(
        "legenda",
        id === "nao" ? "nao" : id.startsWith("pt:") || o?.lingua === "pt" ? "pt" : "original",
      );
      decidiuLegenda = true;
      usarLegenda(id);
    },
  };
}
export const SEM_IDIOMAS = NENHUM;
