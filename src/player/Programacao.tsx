import { useEffect, useState } from "react";
import { EPG_IDS, selecionar, type Guia } from "./epg-core";
import { SITIO } from "./sitio";
import type { Canal } from "./tipos";

const TTL = 5 * 60 * 1000;
let cache: Guia | undefined;
let pedido: Promise<Guia> | undefined;
let ultimaFalha = 0;
async function carregar(): Promise<Guia> {
  if (cache && Date.now() - cache.atualizado < TTL) return cache;
  if (pedido) return pedido;
  if (Date.now() - ultimaFalha < 60000) throw new Error("EPG indisponível");
  pedido = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const r = await fetch(SITIO + "/epg", { signal: controller.signal });
      if (!r.ok) throw new Error("EPG indisponível");
      const g = (await r.json()) as Guia;
      if (!g.canais || typeof g.atualizado !== "number") throw new Error("EPG inválido");
      cache = g;
      return g;
    } catch (e) {
      ultimaFalha = Date.now();
      throw e;
    } finally {
      clearTimeout(timeout);
    }
  })().finally(() => {
    pedido = undefined;
  });
  return pedido;
}

const hora = (t: number) =>
  new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function Programacao({ canal }: { canal: Canal }) {
  const [dados, setDados] = useState<Guia | undefined>(cache);
  const [agora, setAgora] = useState(Date.now);
  const mapeado = !!EPG_IDS[canal.id] && (canal.tipo === "tv" || canal.tipo === "site");
  useEffect(() => {
    if (!mapeado) return;
    let ativo = true;
    const atualizar = () => {
      setAgora(Date.now());
      carregar()
        .then((g) => {
          if (ativo) setDados(g);
        })
        .catch(() => {});
    };
    atualizar();
    const timer = setInterval(atualizar, 60000);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [mapeado]);
  if (!mapeado || !dados || agora - dados.atualizado > 30 * 60 * 1000) return null;
  const { atual, proximo } = selecionar(dados.canais[canal.id] ?? [], agora);
  if (!atual && !proximo) return null;
  const progresso = atual
    ? Math.max(0, Math.min(100, ((agora - atual.inicio) / (atual.fim - atual.inicio)) * 100))
    : 0;
  return (
    <div
      className="programa"
      aria-label="Guia de programação"
      style={{ fontSize: "0.78rem", lineHeight: 1.35, maxWidth: "30rem", minWidth: 0 }}
    >
      {atual && (
        <>
          <div style={{ display: "flex", alignItems: "baseline", minWidth: 0 }}>
            <strong style={{ flexShrink: 0, marginRight: 6 }}>Agora</strong>
            <span
              title={atual.titulo}
              style={{ overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}
            >
              {atual.titulo}
            </span>
            <small style={{ marginLeft: "auto", whiteSpace: "nowrap", opacity: 0.85 }}>
              {hora(atual.inicio)} – {hora(atual.fim)}
            </small>
          </div>
          <div
            role="progressbar"
            aria-label="Progresso previsto do programa"
            aria-valuenow={Math.round(progresso)}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{
              height: 3,
              margin: "4px 0",
              background: "rgba(128, 128, 128, 0.35)",
              borderRadius: 3,
              overflow: "hidden",
            }}
          >
            <div style={{ height: "100%", width: progresso + "%", background: "#16a34a" }} />
          </div>
        </>
      )}
      {proximo && (
        <div style={{ display: "flex", minWidth: 0 }}>
          <strong style={{ flexShrink: 0, marginRight: 6 }}>A seguir {hora(proximo.inicio)}</strong>
          <span
            title={proximo.titulo}
            style={{ overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}
          >
            {proximo.titulo}
          </span>
        </div>
      )}
      {canal.id === "rede-globo-oficial" && (
        <small style={{ opacity: 0.8 }}>Grade de referência; o sinal regional pode variar.</small>
      )}
    </div>
  );
}
