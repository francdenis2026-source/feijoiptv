import { useEffect, useState } from "react";
import { EPG_IDS, selecionar, type Guia } from "./epg-core";
import { GLOBO_GUIAS } from "./epg-globo";
import { SITIO } from "./sitio";
import { useTv } from "./contexto";
import { Figura, pintar } from "./pecas";
import type { Canal } from "./tipos";

const TTL = 5 * 60 * 1000;
const cache = new Map<string, Guia>();
const pedidos = new Map<string, Promise<Guia>>();
const falhas = new Map<string, number>();
async function carregar(canal: string): Promise<Guia> {
  const recente = cache.get(canal);
  if (recente && Date.now() - recente.atualizado < TTL) return recente;
  const pendente = pedidos.get(canal);
  if (pendente) return pendente;
  if (Date.now() - (falhas.get(canal) ?? 0) < 60000) throw new Error("EPG indisponível");
  const pedido = (async () => {
    const buscar = async (url: string) => {
      const r = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error("EPG indisponível");
      const g = (await r.json()) as Guia;
      if (!g.canais || typeof g.atualizado !== "number") throw new Error("EPG inválido");
      return g;
    };
    let guia: Guia;
    try {
      if (GLOBO_GUIAS[canal]) {
        try {
          guia = await buscar(SITIO + "/epg?canal=" + encodeURIComponent(canal));
          if (!guia.canais[canal]?.length) throw new Error("Guia vazio");
        } catch {
          guia = await buscar(SITIO + "/epg");
        }
      } else {
        guia = await buscar(SITIO + "/epg");
      }
      cache.set(canal, guia);
      falhas.delete(canal);
      return guia;
    } catch (e) {
      falhas.set(canal, Date.now());
      throw e;
    }
  })().finally(() => pedidos.delete(canal));
  pedidos.set(canal, pedido);
  return pedido;
}

const hora = (t: number) =>
  new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** No telefone: o programa que está no ar em cada canal. Sem guia, a parte não aparece. */
export function AgoraNaTv() {
  const tv = useTv();
  const [guia, setGuia] = useState<Guia | undefined>(() => cache.get("tv-brasil"));
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    let ativo = true;
    const atualizar = () => {
      setAgora(Date.now());
      /* a resposta traz a grade de todos os canais de uma vez */
      carregar("tv-brasil")
        .then((g) => ativo && setGuia(g))
        .catch(() => {});
    };
    atualizar();
    const timer = setInterval(atualizar, 60000);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, []);
  if (!guia || agora - guia.atualizado > 30 * 60 * 1000) return null;
  const linhas = tv.visiveis
    .flatMap((c) => {
      const p = c.tipo === "tv" && selecionar(guia.canais[c.id] ?? [], agora).atual;
      return p ? [{ c, p }] : [];
    })
    .slice(0, 5);
  if (!linhas.length) return null;
  return (
    <section className="agora">
      <h2 className="titulo">Agora na TV</h2>
      {linhas.map(({ c, p }) => (
        <button type="button" key={c.id} onClick={() => tv.abrir(c)}>
          <span className="placa" style={pintar(c)} aria-hidden="true">
            <Figura c={c} />
          </span>
          <span className="dados">
            <b>{p.titulo}</b>
            <small>
              {c.nome} · até {hora(p.fim)}
            </small>
            <i aria-hidden="true">
              <i style={{ width: ((agora - p.inicio) / (p.fim - p.inicio)) * 100 + "%" }} />
            </i>
          </span>
        </button>
      ))}
    </section>
  );
}

export function Programacao({ canal }: { canal: Canal }) {
  const [dados, setDados] = useState<Guia | undefined>(() => cache.get(canal.id));
  const [agora, setAgora] = useState(Date.now);
  const mapeado =
    (!!EPG_IDS[canal.id] || !!GLOBO_GUIAS[canal.id]) &&
    (canal.tipo === "tv" || canal.tipo === "site");
  useEffect(() => {
    if (!mapeado) return;
    let ativo = true;
    const atualizar = () => {
      setAgora(Date.now());
      carregar(canal.id)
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
  }, [mapeado, canal.id]);
  if (!mapeado || !dados || agora - dados.atualizado > 30 * 60 * 1000) return null;
  const { atual, proximo } = selecionar(dados.canais[canal.id] ?? [], agora);
  if (!atual && !proximo) return null;
  const progresso = atual
    ? Math.max(0, Math.min(100, ((agora - atual.inicio) / (atual.fim - atual.inicio)) * 100))
    : 0;
  return (
    <div className="programa" aria-label="Guia de programação">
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
