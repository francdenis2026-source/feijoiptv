import { lerGuia, type Guia } from "./epg-core";

// Fonte brasileira utilizada pelo agregador Iptv-epgV2. URL fixa: não é um proxy aberto.
const ORIGEM = "https://www.open-epg.com/files/brazil.xml.gz";
const TTL = 10 * 60 * 1000;
let cache: Guia | undefined;
let pendente: Promise<Guia> | undefined;

export async function carregar(): Promise<Guia> {
  const agora = Date.now();
  if (cache && agora - cache.atualizado < TTL) return cache;
  if (pendente) return pendente;
  pendente = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const r = await fetch(ORIGEM, { signal: controller.signal });
      if (!r.ok) throw new Error("EPG indisponível");
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (bytes.length > 8 * 1024 * 1024) throw new Error("EPG muito grande");
      const xml =
        bytes[0] === 31 && bytes[1] === 139
          ? await new Response(
              new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
            ).text()
          : new TextDecoder().decode(bytes);
      if (!xml.includes("<tv") || xml.length > 40 * 1024 * 1024) throw new Error("EPG inválido");
      const guia = lerGuia(xml, Date.now());
      if (!Object.keys(guia.canais).length) throw new Error("EPG sem programação atual");
      cache = guia;
      return guia;
    } catch (e) {
      if (cache && Date.now() - cache.atualizado < 30 * 60 * 1000) return cache;
      throw e;
    } finally {
      clearTimeout(timeout);
    }
  })().finally(() => {
    pendente = undefined;
  });
  return pendente;
}
