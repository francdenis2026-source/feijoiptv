import type { Estilo } from "./visual";

export type Formato = "fileiras" | "grade" | "guia" | "televisor";
export interface Skin {
  id: string;
  nome: string;
  desc: string;
  formato: Formato;
  anima: Estilo;
  cores: [string, string, string];
}
export const SKINS: [Skin, ...Skin[]] = [
  {
    id: "envira",
    nome: "Via Láctea",
    desc: "Céu estrelado e dourado",
    formato: "fileiras",
    anima: "rio",
    cores: ["#08090e", "#f6b94a", "#ee9cc6"],
  },
  {
    id: "acai",
    nome: "Açaí",
    desc: "Roxo de açaí e verde de palmeira",
    formato: "grade",
    anima: "acai",
    cores: ["#33153f", "#b9e34a", "#e58bd0"],
  },
  {
    id: "seringal",
    nome: "Seringal",
    desc: "Claro, cor de látex e barro",
    formato: "guia",
    anima: "seringueira",
    cores: ["#efe7d6", "#a03f1a", "#2f6b43"],
  },
  {
    id: "acre",
    nome: "Estrela do Acre",
    desc: "As cores da bandeira",
    formato: "fileiras",
    anima: "estrela",
    cores: ["#04331c", "#ffd21f", "#ff5a4a"],
  },
  {
    id: "pilha",
    nome: "Rádio de Pilha",
    desc: "O aparelho antigo da varanda",
    formato: "televisor",
    anima: "espectro",
    cores: ["#2a2017", "#ff8a1e", "#ffc56b"],
  },
];
export const skinDe = (id: string | undefined) => SKINS.find((s) => s.id === id) ?? SKINS[0];

export type Opcao<T extends string = string> = [id: T, nome: string, desc: string];
export const FORMATOS: Opcao<Formato>[] = [
  ["fileiras", "Destaque", "Canal em destaque e fileira por categoria"],
  ["grade", "Grade", "Categorias ao lado, cartões grandes"],
  ["guia", "Guia", "Lista numerada e vídeo ao lado"],
  ["televisor", "Televisor", "Um aparelho de TV com seletor"],
];
export const ANIMACOES: Opcao<Estilo>[] = [
  ["rio", "Banzeiro", "Ondas do rio"],
  ["acai", "Cacho de açaí", "Frutos que balançam"],
  ["seringueira", "Seringueira", "Anéis da árvore"],
  ["estrela", "Estrela", "A estrela da bandeira"],
  ["espectro", "Espectro", "Barras de som"],
];
export const foto = (n: string) => `${import.meta.env.BASE_URL}img/fotos/${n}.jpg`;
