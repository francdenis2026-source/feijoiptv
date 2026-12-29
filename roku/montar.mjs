/* Monta o pacote da Roku: roku/FeijoFlix-Roku.zip. Uso: node roku/montar.mjs */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const aqui = import.meta.dirname;
const app = path.join(aqui, "app");
const ler = (f) => JSON.parse(readFileSync(path.join(aqui, f), "utf8"));
const { db } = ler("../src/player/catalogo.json");
const formatos = ler("formatos.json");
const nomes = new Map(db.categorias.map((c) => [c.id, c.nome]));
mkdirSync(path.join(app, "dados"), { recursive: true });
const limpo = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/* A Roku não toca YouTube; canais ocultos também ficam de fora. */
const canais = db.canais
  .filter((c) => ["tv", "radio", "filme"].includes(c.tipo) && !c.oculto)
  .map((c) => ({
    ...c,
    busca: limpo(`${c.nome} ${nomes.get(c.cat) ?? ""} ${c.regiao}`),
  }));
writeFileSync(
  path.join(app, "dados/catalogo.json"),
  JSON.stringify({ categorias: db.categorias, canais }),
);

/* Por endereço, para valer também no catálogo que vem do painel. */
writeFileSync(
  path.join(app, "dados/formatos.json"),
  JSON.stringify(
    Object.fromEntries(canais.filter((c) => formatos[c.id]).map((c) => [c.url, formatos[c.id]])),
  ),
);

const saida = path.join(aqui, "FeijoFlix-Roku.zip");
rmSync(saida, { force: true });
execFileSync("zip", ["-qr9", saida, ".", "-x", ".*"], { cwd: app });
console.log(`${canais.length} canais em ${path.relative(process.cwd(), saida)}`);
