/** IDs XMLTV conferidos no guia brasileiro Open-EPG, fonte utilizada por AyushRao/Iptv-epgV2. */
export const EPG_IDS: Readonly<Record<string, string>> = {
  "amazon-sat": "AmazonSat.br",
  "tv-a-critica": "TVACritica.br",
  "sic-tv": "SICTV.br",
  "rba-tv": "RBATV.br",
  "tv-brasil": "TVBrasil.br",
  "rede-minas": "RedeMinas.br",
  "rede-ngt": "RedeNGT.br",
  sbt: "SBT.br",
  "rede-brasil": "RedeBrasil.br",
  "sbt-news": "SBTNews.br",
  "tv-camara": "TVCamara.br",
  zoomoo: "ZooMoo.br",
  "terra-viva": "TerraViva.br",
  "play-tv": "PlayTV.br",
  "tv-arapuan": "TVArapuan.br",
  "tv-guara": "TVGuara.br",
  "canal-fdr": "CanalFDR.br",
  "tv-pai-eterno": "TVPaiEterno.br",
  "rede-gospel": "RedeGospel.br",
  "canal-rural": "CanalRural.br",
  "woohoo-surf": "WooHooSurf.br",
  "rede-seculo-21": "RedeSeculo21.br",
  "tv-novo-tempo": "TVNovoTempo.br",
  "tv-evangelizar": "TVEvangelizar.br",
  "canal-uol": "CANALUOL.br",
  "globoplay-novelas-oficial": "GloboplayNovelas.br",
  "band-oficial": "Band.br",
  "tv-senado-oficial": "TVSenado.br",
  "tv-justica-oficial": "TVJustica.br",
  "rede-globo-oficial": "Globo.br",
  "globonews-oficial": "GloboNewsHD.br",
  "history-brasil-oficial": "History.br",
  "history-2-brasil-oficial": "History2.br",
  "tv-cultura": "Cultura.br",
  "record-news": "SaoPauloSPRecordNews.br",
  "bandnews-oficial": "BandNews.br",
  "futura-oficial": "Futura.br",
  "record-oficial": "RecordTV.br",
};
export type Programa = { titulo: string; inicio: number; fim: number };
export type Guia = { atualizado: number; canais: Record<string, Programa[]> };
export function dataXmltv(s: string): number {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s+([+-])(\d{2})(\d{2})$/.exec(s.trim());
  if (!m) return NaN;
  const offset = (+m[8]! * 60 + +m[9]!) * (m[7] === "-" ? -1 : 1);
  return Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!) - offset * 60000;
}
function atributo(s: string, nome: string): string {
  return (
    new RegExp("(?:^|\\s)" + nome + "=(?:\"([^\"]*)\"|'([^']*)')")
      .exec(s)
      ?.slice(1)
      .find((v) => v !== undefined) ?? ""
  );
}
function texto(s: string): string {
  return s
    .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, "$1")
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (ent, k: string) => {
      const simples: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
      if (simples[k] !== undefined) return simples[k];
      const cp = k.startsWith("#x") ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ent;
    })
    .trim()
    .slice(0, 240);
}
export function lerGuia(xml: string, agora = Date.now()): Guia {
  const porId = new Map<string, string[]>();
  for (const [canal, id] of Object.entries(EPG_IDS))
    porId.set(id, [...(porId.get(id) ?? []), canal]);
  const canais: Record<string, Programa[]> = {};
  const limite = agora + 8 * 3600000;
  for (const m of xml.matchAll(/<programme\b([^>]*)>([\s\S]*?)<\/programme>/g)) {
    const a = m[1]!,
      ids = porId.get(atributo(a, "channel"));
    if (!ids) continue;
    const inicio = dataXmltv(atributo(a, "start")),
      fim = dataXmltv(atributo(a, "stop"));
    if (!(fim > agora && inicio < limite && fim > inicio)) continue;
    const raw = /<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/.exec(m[2]!)?.[1];
    if (!raw) continue;
    const titulo = texto(raw);
    if (!titulo) continue;
    for (const id of ids) {
      const lista = (canais[id] ??= []);
      if (!lista.some((p) => p.inicio === inicio && p.fim === fim && p.titulo === titulo))
        lista.push({ titulo, inicio, fim });
    }
  }
  for (const lista of Object.values(canais)) lista.sort((a, b) => a.inicio - b.inicio);
  return { atualizado: agora, canais };
}
export function selecionar(lista: Programa[], agora: number) {
  return {
    atual: lista.find((p) => p.inicio <= agora && agora < p.fim),
    proximo: lista.find((p) => p.inicio > agora),
  };
}
