import { apresentarCanaisBrasil, apresentarCanaisMagostream } from "./busca-canais";
/* Guarda preferências, conversa com o banco quando ele responde e cuida da ativação. */
import { ErroBanco, rpc } from "./banco";
import listas from "./canais-listas.json";
import embutido from "./catalogo.json";
import { CANAIS_BR_NOVOS } from "./canais-br-novos";
import { embaralhar } from "./sha256";
import type { Licenca } from "./licenca";
import type { Catalogo, CodigoLocal } from "./tipos";

const P = "envira."; // prefixo antigo mantido: quem já ativou continua ativado
const memoria = new Map<string, unknown>();
const base = embutido.db as Catalogo;
export const ORIGINAL: Catalogo = {
  ...base,
  canais: [...base.canais, ...CANAIS_BR_NOVOS, ...(listas as Catalogo["canais"])],
  removidos: [...(base.removidos ?? []), "iptvorg-sbt-nova-mutum"],
};
const CODIGOS = embutido.codigos as CodigoLocal[];

export function ler<T>(k: string, padrao: T): T {
  try {
    const v = localStorage.getItem(P + k);
    if (v !== null) return JSON.parse(v) as T;
  } catch {
    /* sem armazenamento: usa a memória */
  }
  return memoria.has(k) && memoria.get(k) !== null ? (memoria.get(k) as T) : padrao;
}
export function gravar(k: string, v: unknown) {
  memoria.set(k, v);
  try {
    if (v === null) localStorage.removeItem(P + k);
    else localStorage.setItem(P + k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

/* ---------- do ícone do iPhone para o Safari ----------
   O iPhone não deixa abrir a miniatura no aplicativo da tela de início, só na aba do Safari, e os dois não
   dividem a memória. O bilhete leva a mesma sessão no "#" do endereço, que não sai do aparelho, e some ao chegar. */
interface Bilhete {
  aparelho: string;
  chave: string;
  canal: string;
}
export const Chegada = { canal: "" };
export function lerBilhete(hash: string): Bilhete | null {
  try {
    const b = JSON.parse(atob(/^#passa=([\w+/=]+)$/.exec(hash)?.[1] ?? "")) as Bilhete;
    return /^[a-z0-9-]{8,60}$/.test(b.aparelho) && /^[a-f0-9]{16,128}$/.test(b.chave) ? b : null;
  } catch {
    return null;
  }
}
const bilhete = lerBilhete(location.hash);
if (bilhete) {
  history.replaceState(null, "", location.pathname);
  gravar("aparelho", bilhete.aparelho);
  gravar("pin", null);
  gravar("favoritos", null);
  gravar("ativacao", { em: Date.now(), chave: bilhete.chave });
  Chegada.canal = String(bilhete.canal ?? "");
}
export function levarAoSafari(canal: string) {
  const chave = ler<{ chave?: string } | null>("ativacao", null)?.chave ?? "";
  const b = btoa(JSON.stringify({ aparelho, chave, canal } satisfies Bilhete));
  location.href = `x-safari-${location.origin}/#passa=${b}`;
}

let aparelho = ler("aparelho", "");
if (!aparelho) {
  aparelho = "ap-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  gravar("aparelho", aparelho);
}
/** O que o painel mostra sobre o aparelho. Nada que identifique a pessoa. */
function ficha() {
  const u = navigator.userAgent;
  const tv = /Tizen|Web0S|webOS|SMART-TV|GoogleTV|AndroidTV|BRAVIA|AFT[A-Z]/i.test(u);
  const tablet = /iPad|Tablet/i.test(u) || (/Android/i.test(u) && !/Mobile/i.test(u));
  const movel = /iPhone|Android/i.test(u);
  const sistema = /Tizen/i.test(u)
    ? "Tizen"
    : /Web0S|webOS/i.test(u)
      ? "webOS"
      : /iPhone|iPad/i.test(u)
        ? "iOS"
        : /Android/i.test(u)
          ? "Android " + (/Android ([\d.]+)/i.exec(u)?.[1] ?? "")
          : /Windows/i.test(u)
            ? "Windows"
            : /Mac OS/i.test(u)
              ? "macOS"
              : "Linux";
  const navegador = window.EnviraNativo
    ? "Aplicativo Android"
    : ((
        [
          [/Edg\//, "Edge"],
          [/OPR\//, "Opera"],
          [/SamsungBrowser/, "Samsung Internet"],
          [/Firefox|FxiOS/, "Firefox"],
          [/Chrome|CriOS/, "Chrome"],
          [/Safari/, "Safari"],
        ] as [RegExp, string][]
      ).find(([r]) => r.test(u))?.[1] ?? "Navegador");
  const tipo = tv ? "TV" : tablet ? "Tablet" : movel ? "Celular" : "Computador";
  const rede = (navigator as { connection?: { effectiveType?: string; downlink?: number } })
    .connection;
  return {
    tipo,
    sistema: sistema.trim(),
    navegador,
    tela: `${screen.width} x ${screen.height}`,
    idioma: navigator.language,
    fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
    rede: rede?.downlink ? `${rede.effectiveType ?? ""} ${rede.downlink} Mbps`.trim() : "",
  };
}
const nomeAparelho = (f: ReturnType<typeof ficha>) =>
  f.sistema === "Tizen"
    ? "TV Samsung"
    : f.sistema === "webOS"
      ? "TV LG"
      : `${f.tipo} ${f.sistema.split(" ")[0]}`;

export type Motivo = "removido" | "outro" | "bloqueado" | "vencido";
export interface Ordem {
  valido: boolean;
  motivo?: Motivo;
  economia?: boolean;
  recado?: string | null;
  catalogo?: number;
  vence?: string | null;
}
export function sessaoFavoritos() {
  const a = ler<Ativacao | null>("ativacao", null);
  return { aparelho, chave: a?.chave, pasta: a?.pasta ?? String(a?.em ?? "local") };
}
interface Ativacao {
  pasta?: string;
  em: number;
  chave?: string;
}
export const Nucleo = {
  /** O banco está instalado e respondeu. */
  online: false,
  db: ORIGINAL,
  impedido: null as Motivo | null,
};

/** Busca o catálogo publicado no painel, se houver um mais novo. */
export async function buscarCatalogo(espera = 8000) {
  const tenho = ler<Catalogo | null>("cache", null);
  const r = await rpc<{ versao: number; dados: Catalogo | null }>(
    "tv_catalogo",
    { p_versao: tenho ? ler("cache.versao", 0) : 0 },
    { espera },
  );
  if (!r.versao) {
    gravar("cache", null);
    gravar("cache.versao", null);
    Nucleo.db = ORIGINAL;
  } else if (r.dados) {
    gravar("cache", r.dados);
    gravar("cache.versao", r.versao);
    Nucleo.db = r.dados;
  } else if (tenho) Nucleo.db = tenho;
  if (r.versao) Nucleo.db = apresentarCanaisBrasil(Nucleo.db, r.versao, ORIGINAL);
}
/** A última licença conhecida, para mostrar também sem internet. */
export const licenca = () => ler<Licenca | null>("licenca", null);
/** Pergunta ao banco o tipo da conta. Sem banco/conta.sql instalado, fica só o vencimento, que vem no pulso. */
export async function buscarLicenca(): Promise<Licenca | null> {
  const chave = ler<Ativacao | null>("ativacao", null)?.chave;
  if (!chave) return licenca();
  const l = await rpc<Licenca | null>(
    "tv_conta",
    { p_aparelho: aparelho, p_chave: chave },
    { espera: 5000 },
  ).catch(() => null);
  if (l && ler<Ativacao | null>("ativacao", null)?.chave === chave) gravar("licenca", l);
  return licenca();
}
/** Conta ao banco o que está tocando e devolve as ordens do painel. */
export async function pulsar(d: Record<string, unknown>, fica = false): Promise<Ordem | null> {
  const chave = ler<Ativacao | null>("ativacao", null)?.chave;
  if (!chave) return null;
  const o = await rpc<Ordem>(
    "tv_pulso",
    { p_aparelho: aparelho, p_chave: chave, p_d: d },
    { fica },
  );
  /* saiu da conta enquanto o pedido estava no caminho: a resposta não vale mais */
  if (ler<Ativacao | null>("ativacao", null)?.chave !== chave) return null;
  Nucleo.online = true;
  Nucleo.impedido = o.valido ? null : (o.motivo ?? "bloqueado");
  if (o.motivo === "removido" || o.motivo === "outro") {
    gravar("pastaAnterior", sessaoFavoritos().pasta);
    gravar("ativacao", null);
  }
  if (o.vence !== undefined) gravar("licenca", { ...licenca(), vence: o.vence });
  return o;
}
/** Sempre termina bem: sem o banco, usa a cópia local. */
export async function iniciar() {
  /* pede ao navegador para não apagar o que guardamos: é o que mantém a pessoa conectada */
  void navigator.storage?.persist?.().catch(() => {});
  Nucleo.db = apresentarCanaisMagostream(
    ler<Catalogo | null>("db", null) ?? ler<Catalogo | null>("cache", null) ?? ORIGINAL,
    ORIGINAL,
  );
  try {
    await buscarCatalogo(6000);
    Nucleo.online = true;
    /* quem entrou sem internet ainda não tem a chave do banco: pega agora, sem pedir o PIN de novo */
    const a = ler<Ativacao | null>("ativacao", null);
    if (a && !a.chave && pinLembrado()) await ativar(pinLembrado()).catch(() => {});
    await Promise.all([pulsar({ estado: "parado", info: ficha() }), reconhecer()]);
  } catch {
    /* segue com a cópia local */
  }
}
export function ativado() {
  const a = ler<Ativacao | null>("ativacao", null);
  return !!a && !Nucleo.impedido && (!Nucleo.online || !!a.chave);
}
/** Sai da conta: o aparelho esquece o PIN e o nome. Favoritos e aparência ficam. */
export function sairDaConta() {
  gravar("ativacao", null);
  gravar("quem", "");
  gravar("licenca", null);
  gravar("pin", null);
}
export const codigoLocal = (codigo: string) => {
  const h = embaralhar(codigo);
  return CODIGOS.find((c) => c.h === h) ?? null;
};
export const codigosDeFabrica = CODIGOS.filter((c) => !c.dono).length;
/** Nomes de pessoas ficam sempre em maiúsculas. */
export const nomePessoa = (n: string) =>
  n.replace(/[·<>]/g, "").replace(/\s+/g, " ").trim().toLocaleUpperCase("pt-BR");
/** Nome de quem usa: vem do cadastro do PIN e fica lembrado neste aparelho. */
export const quemUsa = () => nomePessoa(ler<string>("quem", ""));
/** Pergunta ao banco de quem é o PIN usado aqui. Sem resposta, fica o último nome conhecido. */
async function reconhecer() {
  const chave = ler<Ativacao | null>("ativacao", null)?.chave;
  if (!chave) return;
  const nome = await rpc<string>(
    "tv_quem",
    { p_aparelho: aparelho, p_chave: chave },
    { espera: 4000 },
  ).catch(() => null);
  if (nome !== null) gravar("quem", nomePessoa(nome));
}

/** O aparelho lembra o PIN até a pessoa sair da conta. */
export const pinLembrado = () => ler<string>("pin", "");
export async function ativar(codigo: string) {
  let chave: string | undefined;
  if (Nucleo.online) {
    const f = ficha();
    const r = await rpc<{ chave?: string; erro?: string }>("tv_ativar", {
      p_codigo: codigo,
      p_aparelho: aparelho,
      p_nome: nomeAparelho(f),
      p_info: f,
    });
    if (!r.chave) throw new ErroBanco(r.erro || "O código não foi aceito.");
    chave = r.chave;
  } else {
    await new Promise((ok) => setTimeout(ok, 250));
    if (!codigoLocal(codigo))
      throw new Error("Código não encontrado. Confira os números e tente de novo.");
  }
  Nucleo.impedido = null;
  const mesmo = codigo === pinLembrado();
  const pasta = mesmo
    ? ler("ativacao", null)
      ? sessaoFavoritos().pasta
      : ler("pastaAnterior", String(Date.now()))
    : String(Date.now());
  gravar("pastaAnterior", null);
  if (!mesmo) gravar("favoritos", null);
  gravar("ativacao", { em: Date.now(), pasta, chave });
  gravar("pin", codigo);
  gravar("quem", ""); // o PIN pode ser de outra pessoa
  gravar("licenca", null);
  await reconhecer();
}
