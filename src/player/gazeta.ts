/* Escolhe a edição do Gazeta Alerta que deve abrir, a partir da lista de transmissões
   do canal oficial da TV Gazeta do Acre no YouTube. */
export const LISTA_GAZETA = "UULV5R9fUkH1iru752mgABqpGw";

/** O programa vai ao ar às 11h45 no Acre (16h45 UTC). Uma edição sem nenhuma visualização
    ainda está agendada: só vale perto do horário, senão o player mostraria uma contagem. */
export function edicaoAtual(feed: string, agora: Date): string | null {
  const minuto = agora.getUTCHours() * 60 + agora.getUTCMinutes();
  const naHora = minuto >= 16 * 60 + 40 && minuto < 19 * 60;
  for (const e of feed.split("<entry>").slice(1)) {
    if (!/<title>[^<]*gazeta alerta/i.test(e)) continue;
    const id = /<yt:videoId>([\w-]{11})</.exec(e)?.[1];
    const vista = !/views="0"/.test(e);
    if (id && (vista || naHora)) return id;
  }
  return null;
}
