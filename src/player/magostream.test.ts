import { describe, expect, it } from "vitest";
import { apresentarCanaisMagostream, removidosDoPacote } from "./busca-canais";
import type { Catalogo, Canal } from "./tipos";

const canal = (id: string, numero: number): Canal => ({
  id, numero, nome: id, tipo: "tv", cat: "regionais", regiao: "BR", url: "/sinal-teste/" + id,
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
  it("inclui sinais verificados sem duplicar e respeita remoções do painel", () => {
    const modelo = base([canal("plena-tv", 2)]);
    const antigo = base([canal("outro", 1)]);
    const atualizado = apresentarCanaisMagostream(antigo, modelo);
    expect(atualizado.canais.map((c) => c.id)).toEqual(["outro", "plena-tv"]);
    const removido = { ...antigo, removidos: ["plena-tv"] };
    expect(apresentarCanaisMagostream(removido, modelo).canais).toHaveLength(1);
    expect(removidosDoPacote(antigo.canais, modelo)).toEqual(["plena-tv"]);
  });
  it("canal do pacote removido no painel não volta", () => {
    const modelo = base([canal("mago-globo", 1), canal("mago-band", 2)]);
    const canais = [canal("outro", 3), canal("mago-band", 2)];
    const salvo = { ...base(canais), removidos: removidosDoPacote(canais, modelo) };
    expect(salvo.removidos).toEqual(["mago-globo"]);
    expect(apresentarCanaisMagostream(salvo, modelo).canais).toEqual(canais);
  });
  it("ignora no catálogo publicado o que saiu do pacote, e só isso", () => {
    const publicado = base([canal("outro", 1), canal("mago-retirado", 2), canal("mago-band", 3)]);
    const r = apresentarCanaisMagostream(publicado, base([canal("mago-band", 9)]));
    expect(r.canais.map((c) => c.id)).toEqual(["outro", "mago-band"]);
  });
});
