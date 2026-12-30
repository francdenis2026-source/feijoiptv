import type { Canal, Catalogo } from "./tipos";

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const GLOBO_SP = "tv-globo-sao-paulo";
const globoSp = (c: Canal) =>
  c.tipo === "tv" &&
  (c.id === GLOBO_SP || /^tv globo (sao paulo|sp)$/.test(normalizar(c.nome).trim()));

const HISTORY = "history";
const historyChannel = (c: Canal) =>
  c.tipo === "tv" && (c.id === HISTORY || /^history( channel)?$/.test(normalizar(c.nome).trim()));

export function textoBuscaCanal(c: Canal, categoria = "") {
  const nomes = globoSp(c)
    ? "TV Globo São Paulo Globo SP Rede Globo Globo Paulista"
    : historyChannel(c)
      ? "History Channel Canal History"
      : "";
  return normalizar([c.nome, c.serie ?? "", c.regiao, c.desc ?? "", categoria, nomes].join(" "));
}

export function correspondeCanal(c: Canal, termo: string, categoria = "") {
  const palavras = normalizar(termo.trim()).split(/\s+/).filter(Boolean);
  const texto = textoBuscaCanal(c, categoria);
  return palavras.every((p) => texto.includes(p)) || String(c.numero).startsWith(termo.trim());
}

/** Exibe os canais durante a transição do catálogo antigo já identificado.
 * Uma edição posterior no painel tem prioridade, inclusive a ocultação.
 */
export function apresentarCanaisBrasil(db: Catalogo, versao: number, modelo: Catalogo): Catalogo {
  let canais = db.canais.map((c) => {
    if (globoSp(c) && c.nome === "TV Globo Sao Paulo") return { ...c, nome: "TV Globo São Paulo" };
    if (historyChannel(c) && c.nome === "History") return { ...c, nome: "History Channel" };
    return c;
  });
  if (versao === 1798666548251) {
    for (const id of [GLOBO_SP, HISTORY]) {
      const canal = modelo.canais.find((c) => c.id === id && c.tipo === "tv");
      if (
        !canal ||
        canais.some(
          (c) =>
            c.id === id ||
            c.url === canal.url ||
            (id === GLOBO_SP ? globoSp(c) : historyChannel(c)),
        )
      )
        continue;
      const numero = canais.some((c) => c.numero === canal.numero)
        ? Math.max(0, ...canais.map((c) => c.numero)) + 1
        : canal.numero;
      canais = [...canais, { ...canal, numero }];
    }
  }
  return { ...db, canais };
}

export const ehGloboSp = globoSp;
export const ehHistoryChannel = historyChannel;
