import { createHash } from "node:crypto";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import catalogo from "./catalogo.json";
import { escreverM3U, lerM3U } from "./m3u";
import { sha256 } from "./sha256";
import type { Catalogo } from "./tipos";

const db = catalogo.db as Catalogo;

describe("player", () => {
  it("calcula o mesmo sha256 do Node", () => {
    for (const t of ["", "abc", "x".repeat(55), "x".repeat(56), "y".repeat(200)])
      expect(sha256(t)).toBe(createHash("sha256").update(t).digest("hex"));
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
