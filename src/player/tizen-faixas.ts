/* Áudios e legendas nas TVs Samsung. Quem decodifica é a TV; aqui só se escolhe a faixa e se escreve a legenda. */
import { curta, limpar, nomeLingua, SEM_IDIOMAS, type Faixa, type Idiomas } from "./idiomas";
import { gravar, ler } from "./nucleo";

interface FaixaTv {
  index: number;
  type: string;
  extra_info: string;
}
interface AVPlay {
  getTotalTrackInfo(): FaixaTv[];
  getCurrentStreamInfo(): FaixaTv[];
  setSelectTrack(tipo: "AUDIO" | "TEXT", indice: number): void;
  setSilentSubtitle(mudo: boolean): void;
}
const lingua = (f: FaixaTv) => {
  try {
    const x = JSON.parse(f.extra_info) as { language?: string; track_lang?: string };
    return curta((x.language ?? x.track_lang ?? "").trim());
  } catch {
    return "";
  }
};

export function ligarFaixasTizen(av: AVPlay, palco: HTMLElement, publicar: (i: Idiomas) => void) {
  let estado: Idiomas = SEM_IDIOMAS;
  let audios: FaixaTv[] = [];
  let textos: FaixaTv[] = [];
  let apaga: ReturnType<typeof setTimeout> | undefined;
  const quadro = document.createElement("div");
  quadro.className = "falas";
  quadro.lang = "pt-BR";
  palco.appendChild(quadro);

  const mudar = (p: Partial<Idiomas>) => publicar((estado = { ...estado, ...p }));
  const calar = () => {
    clearTimeout(apaga);
    quadro.textContent = "";
  };
  const listar = (l: FaixaTv[], nome: string): Faixa[] =>
    l.map((f, i) => ({
      id: String(f.index),
      nome: nomeLingua(lingua(f), l.length > 1 ? `${nome} ${i + 1}` : nome),
    }));
  const escolher = (tipo: "AUDIO" | "TEXT", id: string) => {
    try {
      av.setSelectTrack(tipo, +id);
      return true;
    } catch {
      return false; // a TV recusou a troca: a faixa atual continua
    }
  };
  const usarAudio = (id: string) => escolher("AUDIO", id) && mudar({ audio: id });
  const usarLegenda = (id: string) => {
    calar();
    if (id !== "nao" && !escolher("TEXT", id)) return;
    try {
      av.setSilentSubtitle(id === "nao");
    } catch {
      /* TV sem esse comando: `falar` já ignora o texto */
    }
    mudar({ legenda: id });
  };

  return {
    /** Chamado quando o vídeo começa: antes disso a TV ainda não conhece as faixas. */
    ler() {
      let agora: FaixaTv[] = [];
      try {
        const t = av.getTotalTrackInfo();
        audios = t.filter((f) => f.type === "AUDIO");
        textos = t.filter((f) => f.type === "TEXT");
        agora = av.getCurrentStreamInfo();
      } catch {
        return;
      }
      const tocando = agora.find((f) => f.type === "AUDIO") ?? audios[0];
      mudar({
        audios: listar(audios, "Áudio"),
        audio: String(tocando?.index ?? ""),
        legendas: listar(textos, "Legenda do canal"),
      });
      const pt = audios.find((f) => lingua(f) === "pt");
      if (pt && pt.index !== tocando?.index && ler<string>("audio", "pt") === "pt")
        usarAudio(String(pt.index));
    },
    falar(ms: number, texto: string) {
      calar();
      const t = limpar(texto ?? "");
      if (!t || estado.legenda === "nao") return;
      const s = document.createElement("span");
      s.textContent = t;
      quadro.appendChild(s);
      apaga = setTimeout(calar, ms > 0 ? ms : 5000);
    },
    audio(id: string) {
      const f = audios.find((x) => String(x.index) === id);
      gravar("audio", f && lingua(f) === "pt" ? "pt" : "original");
      usarAudio(id);
    },
    legenda(id: string) {
      usarLegenda(id);
    },
    desligar() {
      calar();
      quadro.remove();
      publicar(SEM_IDIOMAS);
    },
  };
}
