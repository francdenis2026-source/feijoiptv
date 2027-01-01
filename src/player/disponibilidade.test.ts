import { expect, it } from "vitest";
import { disponiveis } from "./disponibilidade";
import { sha256 } from "./sha256";
import type { Canal } from "./tipos";

const tv = { tipo: "tv", url: "https://example.org/tv" } as Canal;
const radio = { ...tv, tipo: "radio" } as Canal;
const em = Date.now();
const falha = { em, fora: { [sha256(tv.url)]: em } };
it("desconta só a TV afetada até o sinal voltar ou mudar de endereço", () => {
  const lista = [tv, radio];
  expect(disponiveis(lista, falha)).toEqual([radio]);
  expect(disponiveis(lista, { em, fora: {} })).toEqual(lista);
  expect(disponiveis([{ ...tv, url: "nova" }], falha)).toHaveLength(1);
});
it("preserva o catálogo se faltar um relatório recente", () => {
  expect(disponiveis([tv], null)).toEqual([tv]);
  expect(disponiveis([tv], falha, em + 7200001)).toEqual([tv]);
});
