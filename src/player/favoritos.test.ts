import { expect, it } from "vitest";
import { juntarFavoritos } from "./favoritos";

it("mantém os favoritos do segundo aparelho e aplica só mudanças locais", () => {
  expect(juntarFavoritos(["sbt", "band"], { sbt: false, cultura: true })).toEqual([
    "band",
    "cultura",
  ]);
});
it("não duplica canais ao repetir o envio e permite remover o último favorito", () => {
  expect(juntarFavoritos(["sbt"], { sbt: true })).toEqual(["sbt"]);
  expect(juntarFavoritos(["sbt"], { sbt: false })).toEqual([]);
});
