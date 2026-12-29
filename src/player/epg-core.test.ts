import { describe, expect, it } from "vitest";
import { dataXmltv, lerGuia, selecionar } from "./epg-core";

describe("guia XMLTV", () => {
  const agora = Date.UTC(2026, 11, 23, 15, 30);
  it("converte o fuso XMLTV e recusa horário inválido", () => {
    expect(dataXmltv("20261223120000 -0300")).toBe(Date.UTC(2026, 11, 23, 15));
    expect(dataXmltv("inválido")).toBeNaN();
  });
  it("seleciona dados reais apenas de canais mapeados e não inventa programa atual", () => {
    const xml =
      '<tv><programme start="20261223120000 -0300" stop="20261223130000 -0300" channel="History.br"><title>História &amp; Ciência</title></programme><programme start="20261223130000 -0300" stop="20261223140000 -0300" channel="History.br"><title>Próximo</title></programme><programme start="20261223120000 -0300" stop="20261223130000 -0300" channel="Desconhecido.br"><title>Ignorar</title></programme></tv>';
    const guia = lerGuia(xml, agora);
    expect(Object.keys(guia.canais)).toEqual(["history-brasil-oficial"]);
    const lista = guia.canais["history-brasil-oficial"]!;
    expect(selecionar(lista, agora).atual?.titulo).toBe("História & Ciência");
    expect(selecionar(lista, agora).proximo?.titulo).toBe("Próximo");
    expect(selecionar(lista, Date.UTC(2026, 11, 23, 20)).atual).toBeUndefined();
  });
});
