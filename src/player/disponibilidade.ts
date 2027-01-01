import { useEffect, useState } from "react";
import { sha256 } from "./sha256";
import type { Canal } from "./tipos";

type Relatorio = { em: number; fora: Record<string, number> };
const validade = 2 * 60 * 60 * 1000;
const url = "https://raw.githubusercontent.com/francdenis2026-source/feijoiptv/sinais/sinais.json";

export function disponiveis(canais: Canal[], dados: Relatorio | null, agora = Date.now()) {
  if (!dados || !Number.isFinite(dados.em) || Math.abs(agora - dados.em) > validade || !dados.fora)
    return canais;
  const fora = new Set(
    Object.entries(dados.fora)
      .filter(([, em]) => Number.isFinite(em) && Math.abs(agora - em) <= validade)
      .map(([hash]) => hash),
  );
  if (!fora.size) return canais;
  return canais.filter((c) => c.tipo !== "tv" || !fora.has(sha256(c.url)));
}

export function useSinais() {
  const [dados, definir] = useState<Relatorio | null>(null);
  useEffect(() => {
    let pedido: AbortController | undefined;
    let ativo = true;
    async function atualizar() {
      if (document.hidden || pedido) return;
      pedido = new AbortController();
      const timer = setTimeout(() => pedido?.abort(), 8000);
      try {
        const r = await fetch(url, {
          signal: pedido.signal,
          cache: "no-store",
          referrerPolicy: "no-referrer",
        });
        if (!r.ok) throw new Error();
        const novo: Relatorio = await r.json();
        if (ativo && novo?.fora && Number.isFinite(novo.em)) definir(novo);
      } catch {
        // Preserva o último relatório durante uma falha de rede.
        if (ativo)
          definir((anterior) =>
            anterior && Date.now() - anterior.em < validade ? anterior : null,
          );
      } finally {
        clearTimeout(timer);
        pedido = undefined;
      }
    }
    void atualizar();
    const timer = setInterval(atualizar, 300000);
    document.addEventListener("visibilitychange", atualizar);
    window.addEventListener("online", atualizar);
    return () => {
      ativo = false;
      pedido?.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
      window.removeEventListener("online", atualizar);
    };
  }, []);
  return dados;
}
