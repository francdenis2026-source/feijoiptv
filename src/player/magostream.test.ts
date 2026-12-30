import { describe, expect, it } from "vitest";
import { apresentarCanaisMagostream } from "./busca-canais";
import type { Catalogo, Canal } from "./tipos";

const canal = (id: string, numero: number): Canal => ({
  id, numero, nome: id, tipo: "tv", cat: "regionais", regiao: "BR", url: "/api/sinal/123",
});
const base = (canais: Canal[]): Catalogo => ({
  versao: 1,
  config: { nome: "", dev: "", dono: "", frase: "", contato: "", skin: "" },
  categorias: [{ id: "regionais", nome: "TVs do Brasil" }],
  canais,
});

describe("catálogo Magostream", () => {
  it("inclui canais ausentes de um catálogo remoto antigo sem repetir IDs", () => {
    const modelo = base([canal("mago-globo", 1), canal("mago-band", 2)]);
    const antigo = base([canal("outro", 1)]);
    const atualizado = apresentarCanaisMagostream(antigo, modelo);
    expect(atualizado.canais.map((c) => c.id)).toEqual(["outro", "mago-globo", "mago-band"]);
    expect(new Set(atualizado.canais.map((c) => c.numero)).size).toBe(3);
    expect(apresentarCanaisMagostream(atualizado, modelo).canais).toHaveLength(3);
  });
});
