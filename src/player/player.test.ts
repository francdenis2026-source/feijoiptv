import { nomePessoa } from "./nucleo";
import { createHash } from "node:crypto";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import catalogo from "./catalogo.json";
import {
  capasDe,
  datarNovos,
  gruposDe,
  idTemporada,
  maisAssistidos,
  novidades,
  paraKids,
} from "./contexto";
import { dataDeBrasilia } from "./hoje";
import { escreverM3U, lerM3U } from "./m3u";
import { sha256 } from "./sha256";
import type { Canal, Catalogo } from "./tipos";

const db = catalogo.db as Catalogo;

describe("player", () => {
  it("calcula o mesmo sha256 do Node", () => {
    for (const t of ["", "abc", "x".repeat(55), "x".repeat(56), "y".repeat(200)])
      expect(sha256(t)).toBe(createHash("sha256").update(t).digest("hex"));
  });
  it("nome de pessoa fica em maiúsculas e sem sobras", () => {
    expect(nomePessoa("  joão   <da> silva · ")).toBe("JOÃO DA SILVA");
  });
  it("só o canal que entrou agora é novidade", () => {
    const c = (id: string, em?: number): Canal => ({ ...db.canais[0]!, id, em }) as Canal;
    const depois = [
      c("antigo"),
      c("entrou"),
      c("voltou", 0),
      c("mes-passado", Date.now() - 30 * 864e5),
    ];
    datarNovos([c("antigo"), c("mes-passado")], depois);
    expect(novidades(depois).map((x) => x.id)).toEqual(["entrou"]);
  });
  it("lê de volta a lista M3U que escreve", () => {
    const lidos = lerM3U(escreverM3U(db.canais, db.categorias, "https://site.com"));
    const esperados = db.canais.filter(
      (c) => c.tipo !== "site" && c.tipo !== "youtube" && !c.oculto,
    );
    expect(lidos.map((x) => x.url)).toEqual(
      esperados.map((c) => (c.url.startsWith("/") ? "https://site.com" + c.url : c.url)),
    );
  });
  it("não repete número nem id, e toda categoria existe", () => {
    const cats = new Set(db.categorias.map((c) => c.id));
    expect(new Set(db.canais.map((c) => c.id)).size).toBe(db.canais.length);
    expect(new Set(db.canais.map((c) => c.numero)).size).toBe(db.canais.length);
    expect(db.canais.filter((c) => !cats.has(c.cat))).toEqual([]);
  });
  it("importa episódios, junta por série e separa por temporada", () => {
    const texto = ["S01E02 Dois", "S01E01 Um", "S02E01"]
      .map((n, i) => `#EXTINF:-1 group-title="Séries",Zé S/A ${n}\nhttps://x.com/${i}.mp4`)
      .join("\n");
    const eps = lerM3U(texto).map((x, i): Canal => ({
      ...x,
      id: "e" + i,
      numero: 0,
      cat: "series",
    }));
    expect(eps.map((c) => [c.serie, c.temp, c.ep, c.nome])).toEqual([
      ["Zé S/A", 1, 2, "Dois"],
      ["Zé S/A", 1, 1, "Um"],
      ["Zé S/A", 2, 1, "Episódio 1"],
    ]);
    expect(lerM3U(escreverM3U(eps, db.categorias, ""))[0]).toMatchObject({ temp: 1, ep: 2 });
    expect(capasDe(eps).map((c) => c.regiao)).toEqual(["2 temporadas · 3 episódios"]);
    const temps = gruposDe("series", db, eps, idTemporada(eps[0]!));
    expect(temps.map((g) => g.itens.map((c) => c.nome))).toEqual([["Um", "Dois"], ["Episódio 1"]]);
    expect(gruposDe("filmes", db, eps)).toEqual([]);
  });
  it("não traz canal adulto na lista de fábrica", () => {
    const adulto = /xxx|playboy|sexy|sex ?prive|sextreme|hentai|brasileirinhas/i;
    expect(db.canais.filter((c) => adulto.test(c.nome)).map((c) => c.nome)).toEqual([]);
  });
  it("Modo Kids só mostra infantis e respeita a escolha do painel", () => {
    const kids = db.canais.filter(paraKids);
    expect(kids.length).toBeGreaterThan(0);
    expect(kids.every((c) => c.cat === "infantil")).toBe(true);
    expect(kids.some((c) => c.id === "retrocrush")).toBe(false);
    const c = kids[0]!;
    expect([
      paraKids({ ...c, kids: false }),
      paraKids({ ...c, cat: "filmes", kids: true }),
    ]).toEqual([false, false]);
  });
  it("mais assistidos vêm do maior tempo para o menor, sem as espiadas", () => {
    expect(maisAssistidos({ a: 90, espiada: 55, b: 4000, c: 60 })).toEqual(["b", "a", "c"]);
  });
  it("a data é a de Brasília, não a de Londres nem a do aparelho", () => {
    expect(dataDeBrasilia(Date.UTC(2027, 0, 1, 2, 59))).toBe("31 de dezembro de 2026");
    expect(dataDeBrasilia(Date.UTC(2027, 0, 1, 3, 0))).toBe("1 de janeiro de 2027");
  });
  it("só guarda códigos embaralhados", () => {
    expect(JSON.stringify(catalogo.codigos)).not.toMatch(/"\d{6}"/);
  });
  it.each([
    ["/tv/index.html", "/"],
    ["/tv", "/"],
    ["/tv/painel.html", "/painel"],
  ])("leva o endereço antigo %s para %s", async (de, para) => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: [de] }),
    });
    await router.load();
    expect(router.state.location.pathname).toBe(para);
  });
});
