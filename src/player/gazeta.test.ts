import { expect, it } from "vitest";
import { escolher } from "./gazeta";

const e = (id: string, t: string, v: number, em: string) =>
  `<entry><yt:videoId>${id}</yt:videoId><title>AO VIVO: ${t}</title><published>${em}</published><media:statistics views="${v}"/></entry>`;
const feed =
  "<title>Live streams</title>" +
  e("igrejahoje1", "Igreja", 52, "2026-12-23T15:10:00+00:00") +
  e("alertahoje1", "Gazeta Alerta | 23/12", 0, "2026-12-23T16:08:00+00:00") +
  e("manchete001", "Gazeta em Manchete", 975, "2026-12-23T13:32:00+00:00") +
  e("alertaontem", "Gazeta Alerta | 22/12", 8229, "2026-12-22T19:41:00+00:00");
const cedo = new Date("2026-12-23T12:00:00Z");
const hora = new Date("2026-12-23T16:45:00Z");

it("Gazeta Alerta: a de ontem até a hora do programa, depois a de hoje", () => {
  expect(escolher(feed, cedo, true)).toBe("alertaontem");
  expect(escolher(feed, hora, true)).toBe("alertahoje1");
});
it("TV Gazeta: a transmissão mais recente que já começou, e o Alerta na hora dele", () => {
  expect(escolher(feed, cedo, false)).toBe("igrejahoje1");
  expect(escolher(feed, hora, false)).toBe("alertahoje1");
});
it("não inventa transmissão quando a lista vem vazia", () => {
  expect(escolher("", hora, true)).toBeNull();
  expect(escolher("", hora, false)).toBeNull();
});
