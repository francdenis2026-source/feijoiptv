import type { Canal, Categoria, Tipo } from "./tipos";

export interface ItemM3U {
  nome: string;
  url: string;
  logo: string;
  grupo: string;
  regiao: string;
  tipo: Tipo;
}
export function tipoDe(url: string, grupo = ""): Tipo {
  if (/youtube\.com|youtu\.be/i.test(url)) return "youtube";
  if (/\.(mp4|mkv|webm|avi)(\?|$)/i.test(url)) return "filme";
  if (/r[aá]dio/i.test(grupo) || /\.(mp3|aac|ogg)(\?|$)/i.test(url)) return "radio";
  return "tv";
}
/* A vírgula que separa o nome é a primeira fora de aspas. */
function nomeDaLinha(l: string) {
  let aspas = false;
  for (let i = 0; i < l.length; i++) {
    if (l[i] === '"') aspas = !aspas;
    else if (l[i] === "," && !aspas) return l.slice(i + 1).trim();
  }
  return "";
}
export function lerM3U(txt: string): ItemM3U[] {
  const saida: ItemM3U[] = [];
  let info: Omit<ItemM3U, "url" | "tipo"> | null = null;
  for (const bruta of txt.split(/\r?\n/)) {
    const l = bruta.trim();
    if (!l) continue;
    if (/^#EXTINF/i.test(l)) {
      const a = new Map<string, string>();
      for (const m of l.matchAll(/([\w-]+)="([^"]*)"/g)) a.set(m[1]!.toLowerCase(), m[2]!);
      info = {
        nome: nomeDaLinha(l) || a.get("tvg-name") || "",
        logo: a.get("tvg-logo") || "",
        grupo: a.get("group-title") || "",
        regiao: a.get("tvg-country") || "",
      };
    } else if (/^#EXTGRP:/i.test(l)) {
      if (info && !info.grupo) info.grupo = l.slice(8).trim();
    } else if (!l.startsWith("#")) {
      if (/^https?:\/\//i.test(l))
        saida.push({
          nome: info?.nome || l.split("/").pop() || "Sem nome",
          url: l,
          logo: info?.logo || "",
          grupo: info?.grupo || "Importados",
          regiao: info?.regiao || "",
          tipo: tipoDe(l, info?.grupo),
        });
      info = null;
    }
  }
  return saida;
}
const limpo = (s: unknown) => String(s ?? "").replace(/["\r\n]/g, " ");
/* Atalhos de site e YouTube não são sinais diretos: ficam fora da lista. */
/** `base` completa os endereços do próprio site, para a lista abrir em outros aplicativos. */
export function escreverM3U(canais: Canal[], cats: Categoria[], base: string) {
  const inteiro = (u = "") => (u.startsWith("/") ? base + u : u);
  const nomes = new Map(cats.map((c) => [c.id, c.nome]));
  return (
    "#EXTM3U\n" +
    canais
      .filter((c) => c.tipo !== "site" && c.tipo !== "youtube" && !c.oculto)
      .map(
        (c) =>
          `#EXTINF:-1 tvg-id="${limpo(c.id)}" tvg-chno="${c.numero || ""}" tvg-logo="${limpo(inteiro(c.logo))}" tvg-country="${limpo(c.regiao)}" group-title="${limpo(nomes.get(c.cat) || c.cat)}",${limpo(c.nome)}\n${inteiro(c.url)}`,
      )
      .join("\n") +
    "\n"
  );
}
