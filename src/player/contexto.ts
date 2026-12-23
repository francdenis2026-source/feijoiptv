import { createContext, useContext, type ReactNode } from "react";
import type { Encaixe } from "./motor";
import type { Formato, Skin } from "./skins";
import type { Canal, Catalogo, Categoria, Config } from "./tipos";
import type { Estilo } from "./visual";

export type Tela = "inicio" | "radio" | "filmes" | "busca" | "aparencia" | "sobre";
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
}
export type Botao = [texto: string, ao?: () => void];
export interface Dialogo {
  titulo: string;
  texto: string;
  botoes: Botao[];
  extra?: ReactNode;
  /** Abre no canto, sem escurecer o vídeo. */
  lado?: boolean;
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
  recentes: string[];
  pontos: Record<string, number>;
  atual: Canal | null;
  foco: Canal | null;
  cheio: boolean;
  tela: Tela;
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
  /** Abre ou fecha a lista de canais por cima da tela. */
  setLista(v: boolean): void;
  vizinho(d: 1 | -1): void;
  favoritar(c: Canal): void;
  mudar(p: Pref): void;
  dialogo(d: Dialogo | null): void;
  aviso(t: string): void;
  telaCheia(): void;
}
export const Contexto = createContext<Tv | null>(null);
export function useTv() {
  const c = useContext(Contexto);
  if (!c) throw new Error("useTv fora do player");
  return c;
}

export const telaDe = (c: Canal): Tela =>
  c.tipo === "radio" ? "radio" : c.tipo === "filme" ? "filmes" : "inicio";
/** Clipe do YouTube: a figura é a cena do vídeo, não um logotipo. */
export const ehClipe = (c: Canal) => c.tipo === "youtube" && !!c.logo?.includes("ytimg.com");
export const subtitulo = (c: Canal) =>
  c.tipo === "site"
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

const porCategoria = (cats: Categoria[], l: Canal[]): Grupo[] =>
  cats
    .map((c) => ({ id: c.id, nome: c.nome, itens: l.filter((x) => x.cat === c.id) }))
    .filter((g) => g.itens.length > 0);
/** O que cada tela mostra, já separado por categoria. */
export function gruposDe(tela: Tela, db: Catalogo, l: Canal[]): Grupo[] {
  if (tela === "radio")
    return porCategoria(
      db.categorias,
      l.filter((c) => c.tipo === "radio"),
    );
  if (tela === "filmes") {
    const g = porCategoria(
      db.categorias,
      l.filter((c) => c.tipo === "filme"),
    )
      .map((x) => (x.id === "infantil" ? { ...x, nome: "Desenhos" } : x))
      .sort((a, b) => +(b.id === "filmes") - +(a.id === "filmes"));
    const aoVivo = porCategoria(
      db.categorias,
      l.filter(
        (c) =>
          (c.tipo === "tv" &&
            (c.cat === "infantil" || c.cat === "variedades" || c.cat === "series")) ||
          (c.tipo === "site" && (c.cat === "filmes" || c.cat === "series" || c.cat === "infantil")),
      ),
    ).map((x) => ({
      ...x,
      id: x.id + "-vivo",
      nome:
        x.id === "infantil"
          ? "Desenhos ao vivo"
          : x.id === "filmes"
            ? "Filmes ao vivo"
            : x.id === "series"
              ? "Séries ao vivo"
              : x.nome,
    }));
    return [...g, ...aoVivo];
  }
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
      { id: "filmes", nome: "Filmes e desenhos", n: n("filme") },
    ].filter((p) => p.n > 0),
  };
}
