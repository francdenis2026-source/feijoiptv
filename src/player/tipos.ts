export type Tipo = "tv" | "radio" | "filme" | "youtube" | "site";
export interface Canal {
  id: string;
  numero: number;
  nome: string;
  cat: string;
  tipo: Tipo;
  regiao: string;
  url: string;
  logo?: string;
  /** Logotipo claro: pede cartão escuro. */
  escuro?: boolean;
  /** Fundo que combina com o logotipo. */
  cor?: string;
  /** Tom escuro da marca, para o destaque. Sem ele, vale `cor`. */
  tom?: string;
  /** O logotipo já vem com esse fundo: pode ocupar o cartão todo. */
  cheia?: boolean;
  desc?: string;
  lic?: string;
  geo?: boolean;
  oculto?: boolean;
  fonteEditada?: boolean;
  /** Nos infantis: aparece no Modo Kids? Sem escolha do administrador, vale paraKids(). */
  kids?: boolean;
  /** Nome da série, quando o vídeo é um episódio. Sem ela, é filme. */
  serie?: string;
  temp?: number;
  ep?: number;
  altura?: number;
  /** Quando entrou na plataforma, em ms: por alguns dias aparece como novo. */
  em?: number;
  /** Línguas das legendas que o canal transmite, como "en". */
  legendas?: string[];
  /** Línguas do áudio, quando há mais de uma. */
  audios?: string[];
}
export interface Categoria {
  id: string;
  nome: string;
}
export interface Config {
  nome: string;
  dev: string;
  dono: string;
  frase: string;
  contato: string;
  skin: string;
}
export interface Catalogo {
  versao: number;
  config: Config;
  categorias: Categoria[];
  canais: Canal[];
  /** Canais do pacote que o administrador removeu: não voltam sozinhos. */
  removidos?: string[];
}
export interface CodigoLocal {
  h: string;
  dono: boolean;
}

/** Ponte do aplicativo Android (ExoPlayer). */
export interface PonteAndroid {
  tocar(url: string, tipo: string, ms: number): void;
  parar(): void;
  pausar(): void;
  continuar(): void;
  buscar(ms: number): void;
  area(x: number, y: number, w: number, h: number): void;
  ajuste(a: string): void;
  qualidade(q: string): void;
  abrirSite(url: string): void;
  sair(): void;
}
declare global {
  interface Window {
    EnviraNativo?: PonteAndroid;
    /** Abre apenas os ajustes do sistema nos celulares e tablets Android. */
    FeijoTela?: { espelhar(): void };
    /** Só existe no aplicativo Android, em aparelhos que aceitam a janela por cima dos outros. */
    FeijoJanela?: { sobrepor(): void };
    /** O aplicativo Android avisa quando entra e sai dessa janela. */
    naJanela?: (ligada: boolean) => void;
    /* APIs da Samsung não têm tipos publicados. */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    webapis?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tizen?: any;
    Motor?: unknown;
    voltar?: () => boolean;
  }
}
