/* A data de hoje em Brasília, contada a partir da hora do servidor e nunca do relógio do aparelho. */
import { useEffect, useState } from "react";
import { PUBLICO, SITIO } from "./sitio";

export const dataDeBrasilia = (ms: number) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" }).format(ms);

/** Fica vazia enquanto o servidor não responde: melhor sem data do que com a data errada. */
export function useHoje() {
  const [hoje, setHoje] = useState("");
  useEffect(() => {
    let vivo = true;
    const ver = async () => {
      try {
        const base = import.meta.env.DEV ? "" : SITIO || PUBLICO;
        const r = await fetch(base + "/hora", { cache: "no-store" });
        const { agora } = (await r.json()) as { agora: number };
        if (vivo) setHoje(dataDeBrasilia(agora));
      } catch {
        /* sem internet: tenta de novo no próximo minuto */
      }
    };
    void ver();
    const t = setInterval(() => document.hidden || void ver(), 60_000);
    document.addEventListener("visibilitychange", ver);
    return () => {
      vivo = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", ver);
    };
  }, []);
  return hoje;
}
