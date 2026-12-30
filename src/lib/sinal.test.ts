import { afterEach, describe, expect, it, vi } from "vitest";
import catalogo from "../player/catalogo.json";
import { transmitirSinal } from "./sinal";

const caminho = catalogo.db.canais.find((c) => c.id.startsWith("mago-"))!.url;
const pedido = (p = caminho, headers?: HeadersInit) =>
  new Request("https://app.example" + p, headers ? { headers } : {});
const env = { MAGOSTREAM_URL_MODELO: "http://kraewert.top:80/demo/demo/{id}.ts" };

afterEach(() => vi.unstubAllGlobals());

describe("transmissão HTTPS", () => {
  it("recusa IDs desconhecidos e pedidos de outros sites", async () => {
    expect((await transmitirSinal(pedido("/api/sinal/inexistente"), env)).status).toBe(404);
    expect((await transmitirSinal(pedido(caminho, { "sec-fetch-site": "cross-site" }), env)).status).toBe(403);
  });
  it("exige configuração e host permitido", async () => {
    expect((await transmitirSinal(pedido(), {})).status).toBe(503);
    expect((await transmitirSinal(pedido(), { MAGOSTREAM_URL_MODELO: "http://localhost/{id}" })).status).toBe(503);
  });
  it("repassa o fluxo sem expor a URL de origem", async () => {
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([71, 0, 0])));
    vi.stubGlobal("fetch", fetchMock);
    const resposta = await transmitirSinal(pedido(), env);
    expect(resposta.status).toBe(200);
    expect(resposta.headers.get("content-type")).toBe("video/mp2t");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(await resposta.arrayBuffer()).toEqual(new Uint8Array([71, 0, 0]).buffer);
  });
  it("não segue redirecionamentos", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 302, headers: { location: "https://example.com" } }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await transmitirSinal(pedido(), env)).status).toBe(502);
    expect(fetchMock.mock.calls).toHaveLength(1);
  });
});
