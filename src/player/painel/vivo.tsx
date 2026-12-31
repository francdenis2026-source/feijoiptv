/* Dados ao vivo do painel: tipos, contas e peças que várias páginas usam. */
import { useState, type ReactNode } from "react";
import { semAcento } from "../contexto";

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
  canal: string | null;
  canal_nome: string | null;
  canal_desde: string | null;
  altura: number;
  kbps: number;
  bytes: number;
  segundos: number;
  travadas: number;
  criado: string;
  visto: string;
  online: boolean;
  /** Sessão encerrada pelo painel. Falta nos bancos sem o banco/um-aparelho.sql. */
  saiu?: boolean;
  hoje: number;
  mes: number;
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
export interface Medida {
  em: string;
  bytes: number;
  segundos: number;
  aparelhos: number;
  travadas: number;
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
  horas: Medida[];
  dias: Medida[];
  canais: { canal: string; nome: string; segundos: number; bytes: number }[];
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
export const banda = (k: number) =>
  k >= 1000
    ? (k / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " Mbps"
    : k + " kbps";
export function duracao(s: number) {
  if (s < 60) return s + " s";
  const m = Math.round(s / 60);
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
export const dia = (s: string) => new Date(s).toLocaleDateString("pt-BR");
/** O aparelho se registra como "Maria · TV Samsung". */
const partes = (a: Aparelho) => {
  const i = a.nome.indexOf(" · ");
  return i < 0 ? ["", a.nome] : [a.nome.slice(0, i), a.nome.slice(i + 3)];
};
export const modeloDe = (a: Aparelho) => partes(a)[1] || "Aparelho";
/** Quem usa: o apelido dado ao aparelho, o nome da conta ou o digitado nas versões antigas. */
export const nomeDe = (a: Aparelho) => a.apelido || a.conta || partes(a)[0] || modeloDe(a);
export const contaDe = (v: Vivo, a: Aparelho) => v.codigos.find((c) => c.codigo === a.codigo);
export const vendo = (a: Aparelho) => a.online && a.estado === "tocando";
export const situacaoAparelho = (a: Aparelho): [string, string] =>
  a.bloqueado
    ? ["Bloqueado", "mal"]
    : a.saiu
      ? ["Deslogado", "neutro"]
      : vendo(a)
        ? ["Assistindo", "ok"]
        : a.online
          ? ["Online", "ok"]
          : ["Fora do ar", "neutro"];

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

/** Colunas de uma única medida, com o valor ao passar o mouse, tocar ou usar o teclado. */
export function Colunas({
  itens,
  rotulo,
  valor,
  nome,
  titulo,
}: {
  itens: Medida[];
  rotulo: string;
  valor: (m: Medida) => number;
  nome: (m: Medida, curto?: boolean) => string;
  titulo: (n: number) => string;
}) {
  const [em, setEm] = useState<number | null>(null);
  const maior = Math.max(...itens.map(valor), 1);
  const m = em === null ? null : itens[em];
  const cada = Math.ceil(itens.length / 6);
  return (
    <div className="grafico">
      <div className="g-topo" aria-hidden="true">
        {titulo(maior)}
      </div>
      <div className="g-area" role="list" aria-label={rotulo} onMouseLeave={() => setEm(null)}>
        {itens.map((x, i) => (
          <button
            type="button"
            role="listitem"
            key={x.em}
            aria-label={`${nome(x)}: ${titulo(valor(x))}`}
            className={i === em ? "on" : ""}
            onMouseEnter={() => setEm(i)}
            onFocus={() => setEm(i)}
            onBlur={() => setEm(null)}
          >
            <i style={{ height: `${(valor(x) / maior) * 100}%` }} />
          </button>
        ))}
        {m && em !== null && (
          <div
            className="g-dica"
            style={{ left: `${Math.min(86, Math.max(14, ((em + 0.5) / itens.length) * 100))}%` }}
          >
            <b>{titulo(valor(m))}</b>
            {nome(m)}
            <br />
            {plural(m.aparelhos, "aparelho", "aparelhos")}, {duracao(m.segundos)}
          </div>
        )}
      </div>
      <div className="g-eixo" aria-hidden="true">
        {itens.map((x, i) => (
          <span key={x.em}>{i % cada === 0 ? nome(x, true) : ""}</span>
        ))}
      </div>
    </div>
  );
}
export const nomeHora = (m: Medida, curto?: boolean) => {
  const h = new Date(m.em).getHours();
  return curto ? h + "h" : `Das ${h}h às ${(h + 1) % 24}h`;
};
export const nomeDia = (m: Medida, curto?: boolean) => {
  const [a = "", b = "", c = ""] = m.em.split("-");
  return curto ? `${c}/${b}` : `${c}/${b}/${a}`;
};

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
