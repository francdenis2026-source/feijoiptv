import { MARCAS } from "../categorias";
import { correspondeCanal } from "../busca-canais";
/* Lista viva: abre por cima do vídeo, mostra número e sinal de cada canal e troca sem fechar. */
import { ExternalLink, Search, X, LayoutGrid } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { semAcento, subtitulo, useTv } from "../contexto";
import { focar } from "../foco";
import { useMotor } from "../motor";
import { pintar, SeloIdioma, Tocando } from "../pecas";
import type { Canal } from "../tipos";
import { imagem } from "../sitio";

type Sinal = "vendo" | "sim" | "nao";
const VALE = 5 * 60 * 1000;
/** Resultado das conferências, guardado por 5 minutos entre uma abertura e outra. */
const memoria = new Map<string, { sinal: Sinal; em: number }>();

async function conferir(c: Canal, fim: AbortSignal): Promise<Sinal> {
  const corta = new AbortController();
  const parar = () => corta.abort();
  const t = setTimeout(parar, 9000);
  fim.addEventListener("abort", parar);
  try {
    /* rádio e YouTube não liberam a leitura, mas responder já basta */
    const r = await fetch(c.url, {
      signal: corta.signal,
      mode: c.tipo === "radio" || c.tipo === "youtube" ? "no-cors" : "cors",
    });
    return r.ok || r.type === "opaque" ? "sim" : "nao";
  } catch {
    return "nao";
  } finally {
    clearTimeout(t);
    fim.removeEventListener("abort", parar);
    corta.abort();
  }
}
function useSinais(itens: Canal[]) {
  const [, bate] = useState(0);
  useEffect(() => {
    const fim = new AbortController();
    const fila = itens.filter(
      (c) => c.tipo !== "site" && !(Date.now() - (memoria.get(c.url)?.em ?? 0) < VALE),
    );
    const trabalha = async () => {
      for (let c = fila.shift(); c && !fim.signal.aborted; c = fila.shift()) {
        const sinal = await conferir(c, fim.signal);
        if (fim.signal.aborted) return;
        memoria.set(c.url, { sinal, em: Date.now() });
        bate((n) => n + 1);
      }
    };
    /* espera a animação de entrada terminar */
    const t = setTimeout(() => void Promise.all(Array.from({ length: 5 }, trabalha)), 450);
    return () => {
      clearTimeout(t);
      fim.abort();
    };
  }, [itens]);
  return (c: Canal): Sinal => memoria.get(c.url)?.sinal ?? "vendo";
}
const TEXTO: Record<Sinal, string> = { vendo: "Conferindo", sim: "No ar", nao: "Sem resposta" };

function IconeCategoria({ id }: { id: string }) {
  const Icone = MARCAS[id]?.[0] ?? LayoutGrid;
  return <Icone aria-hidden="true" />;
}

function Logo({ c }: { c: Canal }) {
  const [ruim, setRuim] = useState(false);
  return (
    <span className={"lc-logo" + (c.logo && !ruim ? "" : " letra")} style={pintar(c)}>
      {c.logo && !ruim ? (
        <img
          src={imagem(c.logo)}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setRuim(true)}
        />
      ) : (
        c.nome.slice(0, 1)
      )}
    </span>
  );
}

export function ListaCanais({ fechar }: { fechar: () => void }) {
  const tv = useTv();
  const m = useMotor();
  const { atual, visiveis, db, mais } = tv;
  const [q, setQ] = useState("");
  const [so, setSo] = useState(false);
  const grupos = useMemo(
    () =>
      [
        {
          id: "mais",
          nome: "Mais assistidos",
          itens: mais.flatMap((id) => visiveis.find((c) => c.id === id) ?? []).slice(0, 12),
        },
        ...db.categorias.map((g) => ({ ...g, itens: visiveis.filter((c) => c.cat === g.id) })),
      ].filter((g) => g.itens.length),
    [db, visiveis, mais],
  );
  const [cat, setCat] = useState(atual?.cat ?? grupos[0]?.id ?? "");
  const t = semAcento(q.trim());
  const [limite, setLimite] = useState(60);
  const itens = useMemo(
    () =>
      t
        ? visiveis.filter((c) =>
            correspondeCanal(c, t, db.categorias.find((g) => g.id === c.cat)?.nome),
          )
        : (grupos.find((g) => g.id === cat)?.itens ?? []),
    [t, cat, grupos, visiveis, db.categorias],
  );
  const pagina = useMemo(() => (t ? itens.slice(0, limite) : itens), [t, itens, limite]);
  const sinal = useSinais(pagina);
  const mostra = so ? pagina.filter((c) => c.tipo !== "site" && sinal(c) === "sim") : pagina;
  const noAr = pagina.filter((c) => c.tipo !== "site" && sinal(c) === "sim").length;
  const conferindo = pagina.some((c) => c.tipo !== "site" && sinal(c) === "vendo");
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const alvo = caixa.current?.querySelector<HTMLElement>(".lc-canal.agora, .lc-canal");
    focar(alvo);
  }, []);
  /* a categoria aberta fica sempre à vista */
  useEffect(() => {
    caixa.current
      ?.querySelector(".lc-cat.on")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [cat]);

  return (
    <div id="lista" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="lc" ref={caixa} role="dialog" aria-label="Lista de canais">
        <header>
          <div>
            <h2>Canais</h2>
            <p role="status">
              <i className={"lc-luz " + (conferindo ? "vendo" : "sim")} />
              {conferindo ? "Conferindo o sinal" : `${noAr} no ar`} de {itens.length}
            </p>
          </div>
          <button
            type="button"
            className={"lc-so f" + (so ? " on" : "")}
            aria-pressed={so}
            onClick={() => setSo(!so)}
          >
            Só no ar
          </button>
          <button type="button" className="icone f" aria-label="Fechar lista" onClick={fechar}>
            <X />
          </button>
        </header>
        <label className="lc-busca">
          <Search />
          <input
            className="f"
            type="search"
            value={q}
            onChange={(e) => {
              setLimite(60);
              setQ(e.target.value);
            }}
            placeholder="Nome ou número do canal"
            aria-label="Buscar por nome ou número"
          />
        </label>
        <div className="lc-corpo">
          <nav className="lc-cats rola" data-trava="lista" aria-label="Categorias">
            {grupos.map((g) => (
              <button
                type="button"
                key={g.id}
                className={"lc-cat f" + (!t && g.id === cat ? " on" : "")}
                aria-pressed={!t && g.id === cat}
                onClick={() => {
                  setQ("");
                  setCat(g.id);
                }}
              >
                <IconeCategoria id={g.id} />
                <span>{g.nome}</span>
                <b>{g.itens.length}</b>
              </button>
            ))}
          </nav>
          <div className="lc-canais rola" data-trava="lista" key={t ? "busca" : cat}>
            {mostra.map((c, i) => {
              const s = sinal(c);
              const agora = atual?.id === c.id;
              return (
                <button
                  type="button"
                  key={c.id}
                  className={"lc-canal f" + (agora ? " agora" : "")}
                  style={{ animationDelay: `${Math.min(i, 12) * 28}ms` }}
                  aria-current={agora || undefined}
                  onClick={() => tv.abrir(c)}
                >
                  <span className="num">{c.numero}</span>
                  <Logo c={c} />
                  <span className="lc-nome">
                    <b>{c.nome}</b>
                    <small>
                      <SeloIdioma c={c} />
                      {subtitulo(c)}
                    </small>
                  </span>
                  {agora ? (
                    <span className="lc-estado">
                      <Tocando parado={m.estado !== "tocando"} />
                    </span>
                  ) : c.tipo === "site" ? (
                    <ExternalLink />
                  ) : (
                    <span className="lc-estado" title={TEXTO[s]}>
                      <i className={"lc-luz " + s} />
                      <small>{TEXTO[s]}</small>
                    </span>
                  )}
                </button>
              );
            })}
            {pagina.length < itens.length && (
              <button
                type="button"
                className="bt f mais-resultados"
                onClick={() => setLimite((n) => n + 60)}
              >
                Mostrar mais ({pagina.length} de {itens.length})
              </button>
            )}
            {!mostra.length && (
              <p className="lc-nada">
                {so && conferindo
                  ? "Conferindo quais estão no ar."
                  : t
                    ? "Nenhum canal com esse nome ou número."
                    : "Nenhum canal desta categoria respondeu agora."}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
