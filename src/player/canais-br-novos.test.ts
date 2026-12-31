import { describe, expect, it } from "vitest";
import { apresentarCanaisMagostream } from "./busca-canais";
import { CANAIS_BR_NOVOS } from "./canais-br-novos";
import { CANAIS_BR_VERIFICADOS } from "./canais-verificados-brasil";
import type { Catalogo } from "./tipos";

const vazio: Catalogo = {
  versao: 1,
  config: { nome: "", dev: "", dono: "", frase: "", contato: "", skin: "" },
  categorias: ["religiosos", "musica", "regionais"].map((id) => ({ id, nome: id })),
  canais: [],
};
describe("novos canais brasileiros", () => {
  it("incorpora os canais verificados e respeita remoções", () => {
    const modelo = { ...vazio, canais: CANAIS_BR_NOVOS };
    expect(CANAIS_BR_NOVOS.every((c) => CANAIS_BR_VERIFICADOS.has(c.id))).toBe(true);
    const salvo = { ...vazio, removidos: [CANAIS_BR_NOVOS[0]!.id] };
    const resultado = apresentarCanaisMagostream(salvo, modelo);
    expect(resultado.canais.map((c) => c.id)).toEqual(CANAIS_BR_NOVOS.slice(1).map((c) => c.id));
  });
});
