import type { LucideIcon } from "lucide-react";
import { createContext, useContext, type ReactNode } from "react";
import type { Encaixe } from "./motor";
import type { Formato, Skin } from "./skins";
import type { Canal, Catalogo, Categoria, Config } from "./tipos";
import type { Estilo } from "./visual";

export type Tela =
  "inicio" | "favoritos" | "radio" | "filmes" | "series" | "busca" | "aparencia" | "sobre";
export interface Pref {
  skin?: string | undefined;
  formato?: Formato | undefined;
  anima?: Estilo | undefined;
  ajuste?: Encaixe | undefined;
  filtro?: string | undefined;
  qualidade?: string | undefined;
  inicio?: string | undefined;
  /** Tamanho da legenda; 1 é o normal. */
  letra?: number | undefined;
  /** Sem escolha, segue o ajuste de movimento do aparelho. */
  movimento?: string | undefined;
  /** O vídeo fica numa janela solta por cima do guia. */
  flutua?: boolean | undefined;
  /** Barra de categorias fixa aberta. Aberta por padrão no computador. */
  barra?: boolean | undefined;
}
export type Botao = [texto: string, ao?: (() => void) | undefined, Icone?: LucideIcon];
export interface Dialogo {
  titulo: string;
  texto: string;
  botoes: Botao[];
  extra?: ReactNode;
  /** Abre no canto, sem escurecer o vídeo. */
  lado?: boolean;
  /** Lista de atalhos embaixo do nome de quem usa. */
  menu?: boolean;
  /** O canal que não abriu: a janela mostra a marca dele. */
  fora?: Canal;
}
export interface Grupo {
  id: string;
  nome: string;
  itens: Canal[];
}
export interface Tv {
  db: Catalogo;
  cfg: Config;
  visiveis: Canal[];
  pref: Pref;
  skin: Skin;
  formato: Formato;
  anima: Estilo;
  calmo: boolean;
  favoritos: string[];
  estadoFavoritos: string;
  recentes: string[];
  /** Os canais com mais tempo assistido neste aparelho. */
  mais: string[];
  pontos: Record<string, number>;
  atual: Canal | null;
  foco: Canal | null;
  cheio: boolean;
  tela: Tela;
  /** Modo Kids: só o que é infantil, com PIN para sair. */
  kids: boolean;
  cats: Record<string, string>;
  setFoco(c: Canal): void;
  irTela(t: Tela): void;
  setCat(tela: string, id: string): void;
  /** Abre em tela inteira (ou leva ao site oficial). */
  abrir(c: Canal): void;
  /** Abre o canal e põe o navegador em tela cheia. */
  abrirCheio(c: Canal): void;
  /** Um clique: toca na miniatura, sem sair do guia. */
  prever(c: Canal): void;
  /** Toca sem sair da tela atual. */
  tocarAqui(c: Canal): void;
  setCheio(v: boolean): void;
  /** Desliga o que está tocando. */
  parar(): void;
  /** Abre ou fecha a lista de canais por cima da tela. */
  setLista(v: boolean): void;
  vizinho(d: 1 | -1): void;
  favoritar(c: Canal): void;
  mudar(p: Pref): void;
  dialogo(d: Dialogo | null): void;
  aviso(t: string): void;
  telaCheia(): void;
  transmitir(): void;
  /** Há uma janela flutuante com o que está tocando. */
  flutuando: boolean;
  /** Põe o vídeo por cima dos outros programas do aparelho. */
  sobrepor(): void;
  /** Miniatura por cima dos outros aplicativos; onde não dá, a janela flutuante daqui. */
  miniatura(): void;
}
export const Contexto = createContext<Tv | null>(null);
export function useTv() {
  const c = useContext(Contexto);
  if (!c) throw new Error("useTv fora do player");
  return c;
}

export const telaDe = (c: Canal): Tela =>
  c.tipo === "radio" ? "radio" : c.tipo !== "filme" ? "inicio" : c.serie ? "series" : "filmes";
/** Clipe do YouTube: a figura é a cena do vídeo, não um logotipo. */
export const ehClipe = (c: Canal) => c.tipo === "youtube" && !!c.logo?.includes("ytimg.com");
export const subtitulo = (c: Canal) =>
  c.ep
    ? `T${c.temp ?? 1} · E${c.ep}`
    : c.tipo === "site"
      ? "Site oficial"
      : c.tipo === "youtube"
        ? ehClipe(c)
          ? c.regiao
          : "YouTube oficial"
        : c.regiao + ((c.altura ?? 0) >= 720 ? " · HD" : "");
export const semAcento = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Do mais para o menos assistido. Menos de um minuto foi só uma espiada e não conta. */
export const maisAssistidos = (segundos: Record<string, number>) =>
  Object.entries(segundos)
    .filter(([, s]) => s >= 60)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

/* ---------- novidades ---------- */
const NOVO_POR = 7 * 24 * 3600 * 1000;
export const ehNovo = (c: Canal) => Date.now() - (c.em ?? 0) < NOVO_POR;
/** Anota a data nos canais que não estavam na lista. Quem volta com `em: 0` não é novidade. */
export function datarNovos(antes: Canal[], depois: Canal[]) {
  const tinha = new Set(antes.map((c) => c.id));
  for (const c of depois) if (!tinha.has(c.id)) c.em ??= Date.now();
}
/** Os novos, do mais recente para o mais antigo. */
export const novidades = (l: Canal[]) => l.filter(ehNovo).sort((a, b) => (b.em ?? 0) - (a.em ?? 0));

/* ---------- Modo Kids ---------- */
export const INFANTIL = "infantil";
/** Estão em "Desenhos e infantil", mas não são para criança pequena. */
const FORA_DO_KIDS = new Set(["retrocrush", "betty-boop-branca-de-neve"]);
export const paraKids = (c: Canal) => c.cat === INFANTIL && (c.kids ?? !FORA_DO_KIDS.has(c.id));

/* ---------- séries: cada episódio é um item do catálogo com o nome da série ---------- */
const chave = (serie: string) => semAcento(serie).trim();
export const idSerie = (serie: string) => "serie:" + chave(serie);
/** A capa da série não toca: leva aos episódios. */
export const ehCapa = (c: Canal) => c.id.startsWith("serie:");
export const idTemporada = (c: Canal) => `temp:${chave(c.serie ?? "")}|${c.temp ?? 1}`;
export const serieAberta = (cat = "") =>
  cat.startsWith("temp:") ? cat.slice(5, cat.lastIndexOf("|")) : "";
export const episodiosDe = (l: Canal[], serie: string) =>
  l
    .filter((c) => c.serie && chave(c.serie) === chave(serie))
    .sort((a, b) => (a.temp ?? 1) - (b.temp ?? 1) || (a.ep ?? 0) - (b.ep ?? 0));
const quantos = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`;
/** Uma capa por série, no lugar dos episódios soltos. */
export function capasDe(l: Canal[]): Canal[] {
  const nomes = new Map(l.flatMap((c) => (c.serie ? [[chave(c.serie), c.serie] as const] : [])));
  return [...nomes.values()].map((serie) => {
    const eps = episodiosDe(l, serie);
    const { temp: _t, ep: _e, ...um } = eps[0]!;
    const temps = new Set(eps.map((c) => c.temp ?? 1)).size;
    return {
      ...um,
      id: idSerie(serie),
      numero: 0,
      nome: serie,
      logo: eps.find((c) => c.logo)?.logo ?? "",
      em: Math.max(...eps.map((c) => c.em ?? 0)),
      regiao: `${quantos(temps, "temporada", "temporadas")} · ${quantos(eps.length, "episódio", "episódios")}`,
      desc: "Abra para escolher a temporada e o episódio.",
    };
  });
}

const porCategoria = (cats: Categoria[], l: Canal[]): Grupo[] =>
  cats
    .map((c) => ({ id: c.id, nome: c.nome, itens: l.filter((x) => x.cat === c.id) }))
    .filter((g) => g.itens.length > 0);
/** Canais ao vivo destas categorias, com nome que não se confunde com o dos filmes. */
const aoVivo = (db: Catalogo, l: Canal[], cats: Record<string, string>) =>
  porCategoria(
    db.categorias,
    l.filter((c) => c.tipo === "tv" && c.cat in cats),
  ).map((x) => ({ ...x, id: x.id + "-vivo", nome: cats[x.id] || x.nome }));
/** O que cada tela mostra, já separado por categoria. Com uma série aberta, separa por temporada. */
export function gruposDe(tela: Tela, db: Catalogo, l: Canal[], sel?: string): Grupo[] {
  if (tela === "radio")
    return porCategoria(
      db.categorias,
      l.filter((c) => c.tipo === "radio"),
    );
  if (tela === "series") {
    const eps = episodiosDe(l, serieAberta(sel));
    if (eps.length)
      return [...new Set(eps.map((c) => c.temp ?? 1))].map((t) => {
        const itens = eps.filter((c) => (c.temp ?? 1) === t);
        return { id: idTemporada(itens[0]!), nome: "Temporada " + t, itens };
      });
    return [
      ...porCategoria(db.categorias, capasDe(l)),
      ...aoVivo(db, l, { series: "Séries ao vivo" }),
    ];
  }
  if (tela === "filmes")
    return [
      ...porCategoria(
        db.categorias,
        l.filter((c) => c.tipo === "filme" && !c.serie),
      )
        .map((x) => (x.id === "infantil" ? { ...x, nome: "Desenhos" } : x))
        .sort((a, b) => +(b.id === "filmes") - +(a.id === "filmes")),
      ...aoVivo(db, l, {
        filmes: "Filmes ao vivo",
        infantil: "Desenhos ao vivo",
        variedades: "",
      }),
    ];
  return porCategoria(
    db.categorias,
    l.filter((c) => c.tipo !== "radio" && c.tipo !== "filme"),
  );
}
export const tempo = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const p = (n: number) => String(n).padStart(2, "0");
  return (h ? h + ":" + p(m) : m) + ":" + p(Math.floor(s % 60));
};

/** Quantos itens há de cada tipo, para mostrar o tamanho do catálogo. */
export function contar(l: Canal[]) {
  const n = (...t: Canal["tipo"][]) => l.filter((c) => t.includes(c.tipo)).length;
  return {
    total: l.length,
    partes: [
      { id: "tv", nome: "Canais de TV", n: n("tv", "site") },
      { id: "radio", nome: "Rádios", n: n("radio") },
      { id: "clipes", nome: "Clipes", n: n("youtube") },
      {
        id: "filmes",
        nome: "Filmes e desenhos",
        n: l.filter((c) => c.tipo === "filme" && !c.serie).length,
      },
      { id: "series", nome: "Episódios de séries", n: l.filter((c) => c.serie).length },
    ].filter((p) => p.n > 0),
  };
}
