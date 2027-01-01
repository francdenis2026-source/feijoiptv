import type { Canal, Catalogo } from "./tipos";
import { CANAIS_BR_VERIFICADOS } from "./canais-verificados-brasil";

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

/** Os canais do pacote que saíram da lista de fábrica (os adultos) somem também
 * das listas já publicadas no painel ou guardadas no aparelho. */
export function semRetirados(db: Catalogo, modelo: Catalogo): Catalogo {
  const ficam = new Set(modelo.canais.map((c) => c.id));
  const retirados = new Set(modelo.removidos ?? []);
  const fontes = new Map(
    modelo.canais.filter((c) => CANAIS_BR_VERIFICADOS.has(c.id)).map((c) => [c.id, c.url]),
  );
  return {
    ...db,
    canais: db.canais
      .filter((c) => !retirados.has(c.id) && (!c.id.startsWith("mago-") || ficam.has(c.id)))
      .map((c) => {
        const url = fontes.get(c.id);
        return !c.fonteEditada && url && url !== c.url ? { ...c, url } : c;
      }),
  };
}

const automatico = (id: string) =>
  id.startsWith("lista-") || id.startsWith("mago-") || CANAIS_BR_VERIFICADOS.has(id);

/** O que do pacote falta na lista salva foi removido pelo administrador. */
export const removidosDoPacote = (canais: Canal[], modelo: Catalogo) => {
  const tem = new Set(canais.map((c) => c.id));
  return modelo.canais.filter((c) => automatico(c.id) && !tem.has(c.id)).map((c) => c.id);
};

/** Incorpora canais do pacote e sinais brasileiros verificados quando faltam no painel. */
export function apresentarCanaisMagostream(db: Catalogo, modelo: Catalogo): Catalogo {
  const canais = semRetirados(db, modelo).canais;
  const removidos = new Set(db.removidos);
  const ids = new Set(canais.map((c) => c.id));
  const nomes = new Set(
    canais.filter((c) => c.tipo === "tv").map((c) => normalizar(c.nome).replace(/[^a-z0-9]/g, "")),
  );
  const urls = new Set(canais.map((c) => c.url));
  const numeros = new Set(canais.map((c) => c.numero));
  const categorias = new Set(db.categorias.map((c) => c.id));
  let numero = Math.max(0, ...numeros);
  for (const canal of modelo.canais) {
    if (!automatico(canal.id) || canal.tipo !== "tv" || removidos.has(canal.id)) continue;
    const indice = canais.findIndex((c) => c.id === canal.id);
    if (indice >= 0) {
      const atual = canais[indice];
      if (atual && atual.url.startsWith("http://kraewert.top"))
        canais[indice] = { ...atual, url: canal.url };
      continue;
    }
    const nome = normalizar(canal.nome).replace(/[^a-z0-9]/g, "");
    if (ids.has(canal.id) || nomes.has(nome) || urls.has(canal.url)) continue;
    const n = numeros.has(canal.numero) ? ++numero : canal.numero;
    numero = Math.max(numero, n);
    canais.push({ ...canal, numero: n, cat: categorias.has(canal.cat) ? canal.cat : "mundo" });
    ids.add(canal.id);
    nomes.add(nome);
    urls.add(canal.url);
    numeros.add(n);
  }
  return { ...db, canais };
}

/** Exibe os canais durante a transição do catálogo antigo já identificado.
 * Uma edição posterior no painel tem prioridade, inclusive a ocultação.
 */
export function apresentarCanaisBrasil(db: Catalogo, versao: number, modelo: Catalogo): Catalogo {
  db = apresentarCanaisMagostream(db, modelo);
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
        db.removidos?.includes(id) ||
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
  if (versao === 1798670534055) {
    const filme = modelo.canais.find((c) => c.id === "elephants-dream" && c.tipo === "filme");
    const nome = (s: string) => normalizar(s).replace(/[^a-z0-9]/g, "");
    if (
      filme &&
      !canais.some(
        (c) =>
          c.id === filme.id ||
          c.url === filme.url ||
          (c.tipo === "filme" && nome(c.nome) === nome(filme.nome)),
      ) &&
      db.categorias.some((c) => c.id === filme.cat)
    ) {
      const numero = canais.some((c) => c.numero === filme.numero)
        ? Math.max(0, ...canais.map((c) => c.numero)) + 1
        : filme.numero;
      canais = [...canais, { ...filme, numero }];
    }
  }
  return { ...db, canais };
}
