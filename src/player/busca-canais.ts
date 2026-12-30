import type { Canal, Catalogo } from "./tipos";

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const GLOBO_SP = "tv-globo-sao-paulo";
const globoSp = (c: Canal) =>
  c.tipo === "tv" &&
  (c.id === GLOBO_SP || /^tv globo (sao paulo|sp)$/.test(normalizar(c.nome).trim()));

export function textoBuscaCanal(c: Canal, categoria = "") {
  const nomes = globoSp(c) ? "TV Globo São Paulo Globo SP Rede Globo Globo Paulista" : "";
  return normalizar([c.nome, c.regiao, c.desc ?? "", categoria, nomes].join(" "));
}

export function correspondeCanal(c: Canal, termo: string, categoria = "") {
  const palavras = normalizar(termo.trim()).split(/\s+/).filter(Boolean);
  const texto = textoBuscaCanal(c, categoria);
  return palavras.every((p) => texto.includes(p)) || String(c.numero).startsWith(termo.trim());
}

/** Exibe a Globo SP durante a transição do catálogo antigo já identificado.
 * Uma edição posterior no painel tem prioridade, inclusive a ocultação do canal.
 */
export function apresentarGloboSp(db: Catalogo, versao: number, modelo: Catalogo): Catalogo {
  let canais = db.canais.map((c) =>
    globoSp(c) && c.nome === "TV Globo Sao Paulo" ? { ...c, nome: "TV Globo São Paulo" } : c,
  );
  if (versao === 1798666548251 && !canais.some(globoSp)) {
    const canal = modelo.canais.find((c) => c.id === GLOBO_SP && c.tipo === "tv");
    if (canal && !canais.some((c) => c.id === canal.id || c.url === canal.url)) {
      const numero = canais.some((c) => c.numero === canal.numero)
        ? Math.max(0, ...canais.map((c) => c.numero)) + 1
        : canal.numero;
      canais = [...canais, { ...canal, numero }];
    }
  }
  return { ...db, canais };
}

export const ehGloboSp = globoSp;
