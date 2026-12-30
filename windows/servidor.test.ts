import path from "node:path";
import { expect, it } from "vitest";
import { ligar } from "./servidor";

it("entrega as telas e não deixa sair da pasta", async () => {
  await ligar(path.resolve("public"), 47839);
  const pedir = async (u: string) => (await fetch("http://127.0.0.1:47839" + u)).status;
  expect(await pedir("/tv/clipe.html")).toBe(200);
  expect(await pedir("/sw.js")).toBe(404);
  expect(await pedir("/nada.js")).toBe(404);
  expect(await pedir("/..%2fpackage.json")).toBe(404);
  expect(await pedir("/..%5cpackage.json")).toBe(404);
  await expect(ligar(path.resolve("public"), 47839)).rejects.toThrow();
});
