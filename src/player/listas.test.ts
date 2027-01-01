import { describe, it, expect } from "vitest";
import { apresentarCanaisMagostream, removidosDoPacote } from "./busca-canais";
import pacotes from "./canais-listas.json";
import original from "./catalogo.json";
import { CANAIS_BR_NOVOS } from "./canais-br-novos";
import type { Catalogo } from "./tipos";

const base = original.db as Catalogo;
const canais = pacotes as Catalogo["canais"];
const modelo = { ...base, canais };
const salvo = { ...base, canais: [] };

describe("listas do player", () => {
  it("não repete códigos nem endereços do catálogo", () => {
    const existentes = [...base.canais, ...CANAIS_BR_NOVOS];
    expect(canais.length).toBeGreaterThan(0);
    for (const chave of ["id", "numero", "url"] as const) {
      const valores = new Set(existentes.map((c) => c[chave]));
      const antes = valores.size;
      canais.forEach((c) => valores.add(c[chave]));
      expect(valores.size).toBe(antes + canais.length);
    }
    expect(canais.every((c) => base.categorias.some((g) => g.id === c.cat))).toBe(true);
  });
  it("atualiza uma vez e preserva alterações, ocultações e exclusões", () => {
    const primeira = apresentarCanaisMagostream(salvo, modelo);
    expect(primeira.canais.length).toBe(canais.length);
    const itens = primeira.canais.slice(1);
    itens[0] = { ...itens[0]!, oculto: true, nome: "Personalizado" };
    const removidos = removidosDoPacote(itens, modelo);
    expect(removidos).toContain(canais[0]!.id);
    const segunda = apresentarCanaisMagostream({ ...salvo, canais: itens, removidos }, modelo);
    expect(segunda.canais).toEqual(itens);
    expect(apresentarCanaisMagostream(segunda, modelo).canais).toEqual(itens);
  });
});
