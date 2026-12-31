import { describe, expect, it } from "vitest";
import { semRetirados } from "./busca-canais";
import type { Canal, Catalogo } from "./tipos";

const canal = (id: string, url: string): Canal => ({
  id, nome: id, url, tipo: "tv", numero: 1, cat: "regionais", regiao: "BR",
});
const catalogo = (canais: Canal[]): Catalogo => ({
  versao: 1,
  config: { nome: "", dev: "", dono: "", frase: "", contato: "", skin: "" },
  categorias: [{ id: "regionais", nome: "TVs do Brasil" }],
  canais,
});

describe("verificação de canais brasileiros", () => {
  it("retira entradas antigas e usa a fonte verificada no catálogo salvo", () => {
    const modelo = { ...catalogo([canal("tv-brasil", "https://exemplo.test/novo.m3u8")]), removidos: ["retirado"] };
    const salvo = catalogo([
      canal("tv-brasil", "https://exemplo.test/antigo.m3u8"),
      canal("retirado", "https://exemplo.test/retirado.m3u8"),
      canal("personalizado", "https://exemplo.test/outro.m3u8"),
    ]);
    const resultado = semRetirados(salvo, modelo);
    expect(resultado.canais.map((c) => c.id)).toEqual(["tv-brasil", "personalizado"]);
    expect(resultado.canais[0]?.url).toBe("https://exemplo.test/novo.m3u8");
  });
});
