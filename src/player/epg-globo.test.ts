import { describe, expect, it } from "vitest";
import { GLOBO_GUIAS, programasGlobo } from "./epg-globo";

describe("guia Globo", () => {
  it("converte horários e inclui o título do filme quando disponível", () => {
    expect(programasGlobo([{ name: "Sessão", metadata: "Filme", startTime: 100, endTime: 200 }]))
      .toEqual([{ titulo: "Sessão · Filme", inicio: 100000, fim: 200000 }]);
  });
  it("ignora entradas inválidas", () => {
    expect(programasGlobo(null)).toEqual([]);
    expect(programasGlobo([{ name: "Inválido", startTime: 200, endTime: 100 }])).toEqual([]);
  });
  it("usa apenas identificadores explícitos", () => {
    expect(Object.hasOwn(GLOBO_GUIAS, "mago-megapix")).toBe(true);
    expect(Object.hasOwn(GLOBO_GUIAS, "__proto__")).toBe(false);
  });
});
