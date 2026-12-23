import { expect, it } from "vitest";
import { edicaoAtual } from "./gazeta";

const e = (id: string, t: string, v: number) =>
  `<entry><yt:videoId>${id}</yt:videoId><title>AO VIVO: ${t}</title><media:statistics views="${v}"/></entry>`;
const feed =
  "<title>Live streams</title>" +
  e("entrevista1", "Gazeta Entrevista", 9) +
  e("alertahoje1", "Gazeta Alerta | 23/12", 0) +
  e("alertaontem", "Gazeta Alerta | 22/12", 8229);

it("abre a edição de ontem enquanto a de hoje só está agendada", () => {
  expect(edicaoAtual(feed, new Date("2026-12-23T12:00:00Z"))).toBe("alertaontem");
});
it("abre a de hoje na hora do programa", () => {
  expect(edicaoAtual(feed, new Date("2026-12-23T16:45:00Z"))).toBe("alertahoje1");
});
it("não inventa edição quando não há nenhuma", () => {
  expect(edicaoAtual(e("entrevista1", "Gazeta Entrevista", 9), new Date())).toBeNull();
});
