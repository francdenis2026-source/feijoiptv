import { ehGloboSp, ehHistoryChannel } from "../busca-canais";
import { Assinatura } from "../assinatura";
import { MARCAS } from "../categorias";
import {
  ArrowLeft,
  Expand,
  ExternalLink,
  Heart,
  ListVideo,
  Play,
  RotateCcw,
  Search,
  Tv as IconeTv,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  contar,
  ehCapa,
  ehClipe,
  gruposDe,
  idSerie,
  serieAberta,
  subtitulo,
  tempo,
  useTv,
  type Grupo,
  type Tela,
  type Tv,
} from "../contexto";
import { sobreIdiomas } from "../idiomas";
import { adiantar, trocar } from "../movimento";
import { Nucleo } from "../nucleo";
import { Cartao, Figura, Fila, Filtros, Linha, pintar, Previa, Vazio } from "../pecas";
import type { Canal } from "../tipos";
import { Programacao } from "../Programacao";
import { imagem } from "../sitio";

function descricao(c: Canal) {
  return (
    c.desc ||
    (c.tipo === "radio" ? "Rádio ao vivo, direto da emissora." : "Canal ao vivo, com sinal aberto.")
  );
}
function Ficha({ c, botoes = true }: { c: Canal; botoes?: boolean }) {
  const tv = useTv();
  const cat = tv.db.categorias.find((x) => x.id === c.cat)?.nome;
  const fav = tv.favoritos.includes(c.id);
  const ponto = tv.pontos[c.id];
  const idiomas = sobreIdiomas(c);
  const toca = tv.atual?.id === c.id;
  return (
    <div className="ficha">
      <div className="entra" key={c.id}>
        <p className="cat">
          {(c.tipo === "tv" || c.tipo === "radio") && <span className="vivo">Ao vivo</span>}
          {cat} · {subtitulo(c)}
        </p>
        <h1>{c.nome}</h1>
        <Programacao canal={c} />
        <p className="desc">{descricao(c)}</p>
        {idiomas && <p className="lic">{idiomas.texto}</p>}
        {(c.lic || c.geo) && (
          <p className="lic">
            {[c.lic, c.geo && "Este sinal só abre no Brasil."].filter(Boolean).join(" ")}
          </p>
        )}
      </div>
      {botoes && (
        <div className="botoes" data-trava="1">
          <button
            type="button"
            className="bt pri f"
            onClick={() => (toca ? tv.abrirCheio(c) : tv.abrir(c))}
          >
            {toca ? (
              <Expand />
            ) : ehCapa(c) ? (
              <ListVideo />
            ) : c.tipo === "site" ? (
              <ExternalLink />
            ) : (
              <Play />
            )}
            {toca
              ? "Tela cheia"
              : ehCapa(c)
                ? "Ver episódios"
                : c.tipo === "site"
                  ? "Abrir site oficial"
                  : ponto
                    ? "Continuar em " + tempo(ponto)
                    : "Assistir"}
          </button>
          {!!ponto && !toca && (
            <button
              type="button"
              className="bt f"
              onClick={() => {
                delete tv.pontos[c.id];
                tv.abrir(c);
              }}
            >
              <RotateCcw /> Do início
            </button>
          )}
          <button
            type="button"
            className={"bt f" + (fav ? " ligado" : "")}
            aria-pressed={fav}
            onClick={() => tv.favoritar(c)}
          >
            <Heart /> {fav ? "Nos favoritos" : "Favoritar"}
          </button>
        </div>
      )}
    </div>
  );
}

/** Sem ninguém mexendo, o destaque passa pelos canais da categoria. Para com o mouse ou o foco nele. */
function useVez(g: Grupo | undefined) {
  const tv = useTv();
  const heroi = useRef<HTMLElement>(null);
  const lista = g?.itens.slice(0, 8) ?? [];
  const inicio = Math.max(
    0,
    lista.findIndex((x) => x.id === tv.foco?.id),
  );
  const [vez, setVez] = useState(0);
  const n = lista.length;
  const anda = !tv.atual && !tv.cheio && !tv.calmo && n > 1;
  useEffect(() => setVez(0), [g?.id, tv.foco?.id]);
  useEffect(() => {
    if (!anda) return;
    const t = setInterval(() => {
      const h = heroi.current;
      if (!document.hidden && !h?.matches(":hover") && !h?.contains(document.activeElement))
        trocar("destaque", () => setVez((v) => v + 1));
    }, PASSO);
    return () => clearInterval(t);
  }, [anda, g?.id, tv.foco?.id, vez]);
  return {
    heroi,
    lista,
    anda,
    i: n ? (inicio + vez) % n : 0,
    ir: (k: number) => trocar("destaque", () => setVez(k - inicio + n)),
    mudou: vez > 0,
  };
}
const PASSO = 6000;

/** Coluna com todas as categorias à vista. No telefone vira uma faixa. */
function Lateral({
  tela,
  gs,
  sel,
  resto,
}: {
  tela: Tela;
  gs: Grupo[];
  sel: string;
  resto?: ReactNode;
}) {
  const tv = useTv();
  const globo = tela === "inicio" ? tv.visiveis.find(ehGloboSp) : undefined;
  const history = tela === "inicio" ? tv.visiveis.find(ehHistoryChannel) : undefined;
  return (
    <aside className="lateral">
      <button
        type="button"
        className="procura f"
        onClick={() => {
          tv.irTela("busca");
          setTimeout(() => document.querySelector<HTMLElement>(".v-busca input")?.focus(), 120);
        }}
      >
        <Search aria-hidden="true" />
        <span>Buscar canais, filmes, séries</span>
      </button>
      {tela === "series" && serieAberta(sel) && (
        <button type="button" className="procura f" onClick={() => tv.setCat("series", "")}>
          <ArrowLeft aria-hidden="true" />
          <span>Todas as séries</span>
        </button>
      )}
      {globo && (
        <button type="button" className="procura f" onClick={() => tv.abrir(globo)}>
          <IconeTv aria-hidden="true" />
          <span>TV Globo São Paulo</span>
        </button>
      )}
      {history && (
        <button type="button" className="procura f" onClick={() => tv.abrir(history)}>
          <IconeTv aria-hidden="true" />
          <span>History Channel</span>
        </button>
      )}
      <Filtros
        rotulo="Categorias"
        classe="categorias"
        itens={gs.map((x) => {
          const m = MARCAS[x.id.startsWith("temp:") ? "series" : x.id.replace(/-vivo$/, "")];
          return {
            id: x.id,
            nome: x.nome,
            conta: x.itens.length,
            ...(m ? { Icone: m[0], tinta: m[1] } : {}),
          };
        })}
        sel={sel}
        ao={(id) => {
          if (id === sel) return;
          const de = gs.findIndex((x) => x.id === sel);
          const para = gs.findIndex((x) => x.id === id);
          const p = gs[para]?.itens[0];
          trocar(
            tv.atual ? "grade" : "lista",
            () => {
              tv.setCat(tela, id);
              if (p) tv.setFoco(p);
            },
            para < de ? -1 : 1,
          );
        }}
        perto={(id) => adiantar(gs.find((x) => x.id === id)?.itens ?? [])}
      />
      {resto}
      {!Nucleo.online && <p className="credito">Sem conexão. Canais salvos no aparelho.</p>}
      <button
        type="button"
        className="total f"
        title="Ver quantos canais há de cada tipo"
        onClick={() => tv.irTela("sobre")}
      >
        <b>{contar(tv.visiveis).total}</b> canais e vídeos
      </button>
      <Assinatura />
    </aside>
  );
}
/** A categoria escolhida. Se ela for curta, as seguintes completam a tela. */
function Grade({ g, gs }: { g: Grupo; gs: Grupo[] }) {
  const blocos = [g];
  let n = g.itens.length;
  for (const x of gs.slice(gs.indexOf(g) + 1)) {
    if (n >= 12) break;
    blocos.push(x);
    n += x.itens.length;
  }
  return (
    <div className="corrida rola" key={g.id}>
      {blocos.map((b, k) => (
        <section key={b.id}>
          <h2 className="titulo">
            {b.nome} <small>{b.itens.length === 1 ? "1 opção" : b.itens.length + " opções"}</small>
          </h2>
          <div className={"grade" + (b.itens.every((x) => x.tipo === "filme") ? " cartazes" : "")}>
            {b.itens.map((x, i) => (
              <Cartao key={x.id} c={x} i={k * 6 + i} />
            ))}
          </div>
          {k === 0 && <Assinatura classe="fim" />}
        </section>
      ))}
    </div>
  );
}

/** Quadro ao lado do texto: o vídeo que toca ou a marca do canal. */
function Quadro({ c }: { c: Canal }) {
  const tv = useTv();
  if (tv.atual) return <Previa vazio="" />;
  /* nem todo clipe tem a capa grande */
  const cena = ehClipe(c) && c.altura ? c.logo?.replace("mqdefault", "hq720") : imagem(c.logo);
  if (c.tipo !== "filme" && !ehClipe(c))
    return (
      <div className="marca-canal vitrine-tv" aria-hidden="true">
        <i className="luz" />
        <span className="placa" key={c.id}>
          <Figura c={c} nome />
        </span>
      </div>
    );
  return (
    <div className="marca-canal" key={c.id} aria-hidden="true">
      {c.tipo === "filme" && c.logo && (
        <img className="borrao" src={imagem(c.logo)} alt="" referrerPolicy="no-referrer" />
      )}
      <Figura c={cena ? { ...c, logo: cena } : c} nome />
    </div>
  );
}

/** Categorias ao lado, um destaque curto e todos os canais da categoria. Serve para TV e filmes. */
function Destaque({ tela }: { tela: Tela }) {
  const tv = useTv();
  const gs = comPessoais(tela, gruposDe(tela, tv.db, tv.visiveis, tv.cats[tela]), tv);
  const g = gs.find((x) => x.id === tv.cats[tela]) ?? gs.find((x) => !PESSOAIS.includes(x.id));
  const vez = useVez(g);
  if (!g) return <SemCanais />;
  /* com vídeo na miniatura, o texto ao lado é sempre o do que está tocando */
  const c =
    tv.atual ||
    (vez.mudou && vez.lista[vez.i]) ||
    gs.flatMap((x) => x.itens).find((x) => x.id === tv.foco?.id) ||
    g.itens[0]!;
  return (
    <div className="quadro">
      <Lateral tela={tela} gs={gs} sel={g.id} />
      <section className="miolo">
        <section className="heroi" ref={vez.heroi} style={pintar(c)}>
          <div className="texto">
            <Ficha c={c} />
            {vez.anda && (
              <div className="passos" aria-hidden="true">
                {vez.lista.map((x, k) => (
                  <button
                    type="button"
                    key={x.id + (k === vez.i)}
                    tabIndex={-1}
                    className={k === vez.i ? "on" : ""}
                    onClick={() => vez.ir(k)}
                  >
                    <i style={{ animationDuration: PASSO + "ms" }} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <Quadro c={c} />
        </section>
        <Grade g={g} gs={gs} />
      </section>
    </div>
  );
}
const PESSOAIS = ["favoritos", "recentes"];
/** Favoritos e vistos por último entram como categorias quando existem. */
function comPessoais(tela: Tela, gs: Grupo[], tv: Tv): Grupo[] {
  const daqui = new Map(gs.flatMap((x) => x.itens).map((c) => [c.id, c]));
  /* na lista de séries, o episódio visto vale pela capa da série */
  const daSerie = (id: string) => {
    const serie = tela === "series" && tv.visiveis.find((c) => c.id === id)?.serie;
    return serie ? daqui.get(idSerie(serie)) : undefined;
  };
  const pegar = (id: string, nome: string, ids: string[]): Grupo[] => {
    const itens = [...new Set(ids.map((x) => daqui.get(x) ?? daSerie(x)))].filter(
      (c): c is Canal => !!c,
    );
    return itens.length && tela !== "radio" ? [{ id, nome, itens }] : [];
  };
  return [
    ...pegar("favoritos", "Favoritos", tv.favoritos),
    ...pegar("recentes", "Vistos por último", tv.recentes),
    ...gs,
  ];
}
const SemCanais = () => (
  <Vazio Icone={IconeTv} titulo="Nenhum canal aqui ainda">
    O dono da plataforma pode adicionar canais pelo painel.
  </Vazio>
);

export function Filmes() {
  return <Destaque tela="filmes" />;
}
export function Series() {
  return <Destaque tela="series" />;
}
export function Inicio() {
  const tv = useTv();
  if (tv.formato === "fileiras") return <Destaque tela="inicio" />;
  const gs = gruposDe("inicio", tv.db, tv.visiveis);
  const g = gs.find((x) => x.id === tv.cats["inicio"]) ?? gs[0];
  if (!g) return <SemCanais />;
  const c = tv.atual || (tv.foco && g.itens.find((x) => x.id === tv.foco?.id)) || g.itens[0]!;
  const filtros = () => (
    <Filtros rotulo="Categorias" itens={gs} sel={g.id} ao={(id) => tv.setCat("inicio", id)} />
  );
  if (tv.formato === "grade")
    return (
      <div className="quadro so-grade">
        <Lateral tela="inicio" gs={gs} sel={g.id} resto={<Previa vazio={tv.skin.id} />} />
        <section className="miolo">
          <Grade g={g} gs={gs} />
        </section>
      </div>
    );
  if (tv.formato === "guia")
    return (
      <div className="v-guia">
        <section>
          {filtros()}
          <div className="linhas rola" data-trava="lista" key={g.id}>
            {g.itens.map((x, i) => (
              <Linha key={x.id} c={x} i={i} />
            ))}
          </div>
        </section>
        <aside>
          <Previa vazio={tv.skin.id} />
          <Ficha c={c} />
        </aside>
      </div>
    );
  return (
    <div className="v-televisor">
      <div className="movel">
        <Previa vazio={tv.skin.id} />
        <div className="controles">
          <span className="num">{c.numero || "–"}</span>
          <div
            className="dial"
            style={{ transform: `rotate(${((c.numero * 37) % 300) - 150}deg)` }}
          />
          <p>{c.nome}</p>
          <div className="grelha" />
        </div>
      </div>
      {filtros()}
      <Fila g={g} />
    </div>
  );
}
