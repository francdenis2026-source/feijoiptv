/* Dados ao vivo do painel: tipos, contas e peças que várias páginas usam. */
import { type ReactNode } from "react";
import { semAcento } from "../contexto";
import { prazo } from "../licenca";

export interface Aparelho {
  id: string;
  codigo: string;
  nome: string;
  apelido: string;
  /** Nome da conta do PIN usado, juntado no painel. */
  conta?: string;
  info: Partial<
    Record<"tipo" | "sistema" | "navegador" | "tela" | "idioma" | "fuso" | "rede", string>
  >;
  ip: string;
  pais: string;
  bloqueado: boolean;
  economia: boolean;
  recado: string | null;
  estado: string;
  /** Início do acesso atual. Falta nos bancos sem o banco/acessos.sql. */
  desde?: string | null;
  criado: string;
  visto: string;
  online: boolean;
  /** Sessão encerrada pelo painel. Falta nos bancos sem o banco/um-aparelho.sql. */
  saiu?: boolean;
}
/** Uma linha do histórico: de quando entrou até o último sinal. */
export interface Acesso {
  id: number;
  codigo: string;
  nome: string;
  modelo: string;
  entrou: string;
  visto: string;
  logado: boolean;
}
export interface Conta {
  codigo: string;
  nome: string;
  nota: string;
  limite: number;
  dias: number | null;
  vence: string | null;
  ativo: boolean;
  dono: boolean;
  criado: string;
  usado: string | null;
  situacao: "ativo" | "bloqueado" | "vencido";
  aparelhos: number;
}
export interface Evento {
  id: number;
  em: string;
  tipo: string;
  texto: string;
  aparelho: string | null;
  codigo: string | null;
  ip: string | null;
}
export interface Vivo {
  agora: string;
  aparelhos: Aparelho[];
  codigos: Conta[];
  eventos: Evento[];
  recusas: number;
  banco: number;
  catalogo: number;
}
export interface Janela {
  titulo: string;
  ok: string;
  corpo: ReactNode;
  perigo?: boolean;
  /** Só informa: some o botão Cancelar. */
  so?: boolean;
  /** false mantém a janela aberta. */
  ao: (f: FormData) => Promise<unknown> | unknown;
}
/** O que cada página recebe do painel. */
export interface Mesa {
  v: Vivo;
  /** Só lê do banco, sem avisar nem atualizar nada. */
  buscar<T>(nome: string, corpo?: Record<string, unknown>): Promise<T>;
  /** Chama uma função do banco, avisa o resultado e atualiza os números. */
  acao<T>(
    nome: string,
    corpo: Record<string, unknown>,
    ok: string | ((r: T) => string),
  ): Promise<T | undefined>;
  confirmar(titulo: string, texto: string, ok: string, ao: () => unknown): void;
  janela(j: Janela): void;
  avisar(t: string, mal?: boolean): void;
}

export const plural = (n: number, um: string, muitos: string) =>
  `${n.toLocaleString("pt-BR")} ${n === 1 ? um : muitos}`;
export function dados(b: number) {
  const u = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let n = b;
  while (n >= 1000 && i < 4) {
    n /= 1000;
    i++;
  }
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: n < 10 && i > 1 ? 1 : 0 })} ${u[i]}`;
}
export function duracao(de: string, ate: string) {
  const m = Math.max(0, Math.round((Date.parse(ate) - Date.parse(de)) / 60000));
  if (m < 1) return "menos de 1 min";
  if (m < 60) return m + " min";
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}
export function faz(quando: string, agora: string) {
  const s = Math.max(0, (Date.parse(agora) - Date.parse(quando)) / 1000);
  if (s < 75) return "agora";
  if (s < 3600) return `há ${Math.round(s / 60)} min`;
  if (s < 86400) return `há ${Math.round(s / 3600)} h`;
  return `há ${plural(Math.round(s / 86400), "dia", "dias")}`;
}
export const dataHora = (s: string) =>
  new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
/** Conta em dia que vence em menos de 5 dias. */
export const vencendo = (c: Conta, agora: string) =>
  c.situacao === "ativo" && !!prazo(c, Date.parse(agora))?.acabando;
export const dia = (s: string) => new Date(s).toLocaleDateString("pt-BR");
/** O aparelho se registra como "Maria · TV Samsung". */
const partes = (a: { nome: string }) => {
  const i = a.nome.indexOf(" · ");
  return i < 0 ? ["", a.nome] : [a.nome.slice(0, i), a.nome.slice(i + 3)];
};
export const modeloDe = (a: { nome: string }) => partes(a)[1] || "Aparelho";
/** Quem usa: o apelido dado ao aparelho, o nome da conta ou o digitado nas versões antigas. */
export const nomeDe = (a: Aparelho) => a.apelido || a.conta || partes(a)[0] || modeloDe(a);
export const contaDe = (v: Vivo, a: Aparelho) => v.codigos.find((c) => c.codigo === a.codigo);
export const situacaoAparelho = (a: Aparelho): [string, string] =>
  a.bloqueado
    ? ["Bloqueado", "mal"]
    : a.saiu
      ? ["Deslogado", "neutro"]
      : a.online
        ? ["Logado", "ok"]
        : ["Fora", "neutro"];
/** "2 h 10 min" para quem está logado; "há 3 h" para quem já saiu. */
export const tempoDe = (v: Vivo, a: Aparelho) =>
  !a.online ? "saiu " + faz(a.visto, v.agora) : a.desde ? duracao(a.desde, v.agora) : "agora";

export async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

export const Selo = ({ t, tom }: { t: string; tom: string }) => (
  <span className={"st " + tom}>{t}</span>
);
export const Numero = ({
  t,
  n,
  sub,
  vivo,
}: {
  t: string;
  n: string | number;
  sub?: string;
  vivo?: boolean;
}) => (
  <div>
    <span className={vivo ? "pulsa" : ""}>{t}</span>
    <b key={n}>{n}</b>
    {sub && <small>{sub}</small>}
  </div>
);

export const slug = (s: string) =>
  semAcento(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "item";
export function idLivre(s: string, usados: { id: string }[]) {
  const u = new Set(usados.map((x) => x.id));
  const b = slug(s);
  let i = b;
  for (let n = 2; u.has(i); n++) i = `${b}-${n}`;
  return i;
}
export const Campo = ({
  nome,
  rotulo,
  ...o
}: { nome: string; rotulo: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <label>
    {rotulo}
    <input name={nome} {...o} />
  </label>
);
export const Tabela = ({ colunas, children }: { colunas: ReactNode[]; children: ReactNode }) => (
  <div className="tabela">
    <table>
      <thead>
        <tr>
          {colunas.map((c, i) => (
            <th key={i}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
