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
  it("ignora no catálogo publicado o que saiu do pacote, e só isso", () => {
    const publicado = base([canal("outro", 1), canal("mago-retirado", 2), canal("mago-band", 3)]);
    const r = apresentarCanaisMagostream(publicado, base([canal("mago-band", 9)]));
    expect(r.canais.map((c) => c.id)).toEqual(["outro", "mago-band"]);
  });
});
