import { afterEach, describe, expect, it, vi } from "vitest";
import { enviarCast, fonteTv, guiaEspelho } from "./transmissao";
import type { Canal } from "./tipos";

const canal: Canal = {
  numero: 1,
  id: "teste",
  tipo: "tv",
  nome: "Ao vivo",
  cat: "tv",
  regiao: "BR",
  url: "https://tv.example.org/ao-vivo.m3u8?qualidade=hd",
};
afterEach(() => vi.unstubAllGlobals());

describe("Transmitir para a TV", () => {
  it("distingue o canal ao vivo do filme e exclui endereços privados e intermediários", () => {
    expect(fonteTv(canal)).toEqual({ url: canal.url, aoVivo: true, mime: "application/x-mpegURL" });
    expect(
      fonteTv({ ...canal, tipo: "filme", url: "https://cdn.example.org/video.mp4" }),
    ).toMatchObject({ aoVivo: false, mime: "video/mp4" });
    for (const url of [
      "/api/sinal/1",
      "http://tv.example.org/canal.m3u8",
      "https://user:pass@tv.example.org/canal.m3u8",
      "https://localhost/tv.m3u8",
      "https://192.168.0.1/tv.m3u8",
      "https://tv.example.org/tv.m3u8?token=abcd",
      "https://tv.example.org/canal.ts",
      "https://tv.example.org/api/canal.m3u8",
    ]) {
      expect(fonteTv({ ...canal, url })).toBeNull();
    }
    expect(fonteTv({ ...canal, tipo: "youtube" })).toBeNull();
    expect(fonteTv({ ...canal, tipo: "radio" })).toBeNull();
  });
  it("orienta o espelhamento de acordo com o sistema", () => {
    expect(guiaEspelho("Android")).toContain("Smart View");
    expect(guiaEspelho("iPhone")).toContain("AirPlay");
    expect(guiaEspelho("Windows")).toContain("Win + K");
    expect(guiaEspelho("Macintosh", true)).toContain("Espelhar a Tela");
  });
  function receptor() {
    const media = {
      playerState: "PLAYING",
      addUpdateListener: vi.fn(),
      removeUpdateListener: vi.fn(),
      getEstimatedTime: () => 42,
      play: vi.fn(),
      pause: vi.fn(),
      seek: vi.fn(),
    };
    const sessao = {
      loadMedia: vi.fn(async () => {}),
      getMediaSession: () => media,
      endSession: vi.fn(),
    };
    let conectado = false;
    const ctx = {
      getCurrentSession: () => (conectado ? sessao : null),
      requestSession: vi.fn(async () => {
        conectado = true;
      }),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("cast", {
      framework: {
        CastContext: { getInstance: () => ctx },
        CastContextEventType: { SESSION_STATE_CHANGED: "estado" },
        SessionState: { SESSION_ENDED: "fim" },
      },
    });
    vi.stubGlobal("chrome", {
      cast: {
        media: {
          MediaInfo: class {
            constructor(
              public url: string,
              public mime: string,
            ) {}
          },
          GenericMediaMetadata: class {},
          LoadRequest: class {
            constructor(public media: object) {}
          },
          StreamType: { LIVE: "LIVE", BUFFERED: "BUFFERED" },
        },
      },
    });
    return { sessao, ctx, media };
  }
  it("envia só a mídia do canal e remove os ouvintes ao voltar", async () => {
    const { sessao, ctx, media } = receptor();
    const estado = vi.fn();
    const controle = await enviarCast(canal, 22, () => true, estado, vi.fn());
    expect(ctx.requestSession).toHaveBeenCalledOnce();
    expect(sessao.loadMedia).toHaveBeenCalledWith({
      media: {
        url: canal.url,
        mime: "application/x-mpegURL",
        streamType: "LIVE",
        metadata: { title: canal.nome },
      },
    });
    controle?.alternar();
    expect(media.pause).toHaveBeenCalledOnce();
    media.playerState = "PAUSED";
    media.addUpdateListener.mock.calls[0]![0](true);
    expect(estado).toHaveBeenCalledWith(true);
    controle?.parar();
    controle?.parar();
    expect(sessao.endSession).toHaveBeenCalledTimes(1);
    expect(media.removeUpdateListener).toHaveBeenCalledOnce();
    expect(ctx.removeEventListener).toHaveBeenCalledOnce();
  });
  it("retoma o filme na posição atual e detecta a desconexão da TV", async () => {
    const { sessao, ctx } = receptor();
    const fim = vi.fn();
    const controle = await enviarCast({ ...canal, tipo: "filme" }, 61, () => true, vi.fn(), fim);
    expect(sessao.loadMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        currentTime: 61,
        media: expect.objectContaining({ streamType: "BUFFERED" }),
      }),
    );
    expect(controle?.posicao()).toBe(42);
    ctx.addEventListener.mock.calls[0]![1]({ sessionState: "fim" });
    expect(fim).toHaveBeenCalledWith(false);
    expect(ctx.removeEventListener).toHaveBeenCalledOnce();
  });
  it("não assume o controle do canal novo se a TV responder tarde", async () => {
    const { sessao } = receptor();
    let atual = true;
    sessao.loadMedia.mockImplementation(async () => {
      atual = false;
    });
    expect(await enviarCast(canal, 0, () => atual, vi.fn(), vi.fn())).toBeNull();
    expect(sessao.endSession).toHaveBeenCalledWith(true);
  });
  it("não interrompe a reprodução local se o pedido for rejeitado", async () => {
    const { sessao } = receptor();
    sessao.loadMedia.mockRejectedValueOnce(Error("recusado"));
    await expect(enviarCast(canal, 0, () => true, vi.fn(), vi.fn())).rejects.toThrow("recusado");
  });
});
