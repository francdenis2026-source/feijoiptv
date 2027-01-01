import { Assinatura } from "../assinatura";
import { MARCAS } from "../categorias";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Expand,
  ExternalLink,
  Heart,
  LayoutGrid,
  ListVideo,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  RotateCcw,
  Search,
  Tv as IconeTv,
} from "lucide-react";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import {
  contar,
  ehCapa,
  ehClipe,
  gruposDe,
  idSerie,
  novidades,
  serieAberta,
  subtitulo,
  tempo,
  useTv,
  type Grupo,
  type Tela,
  type Tv,
} from "../contexto";
import { useEncolher } from "../encolher";
import { sobreIdiomas } from "../idiomas";
import { adiantar, trocar } from "../movimento";
import { gravar, ler, Nucleo } from "../nucleo";
import { Cartao, Figura, Fila, Filtros, Linha, pintar, Previa, Vazio } from "../pecas";
import type { Canal } from "../tipos";
import { AgoraNaTv, Programacao } from "../Programacao";
import { imagem } from "../sitio";
import { ehCelular, emPe } from "../tela-cheia";

function descricao(c: Canal) {
  return (
    /* a anotação de onde veio a lista importada interessa ao painel, não a quem assiste */
    (!c.desc?.startsWith("Fonte da lista") && c.desc) ||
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
    heroi.current?.parentElement?.scrollTo({ top: 0, behavior: "instant" });
  }, [g?.id]);
  /* o foco com que a tela abre não segura o destaque; o de quem chegou nele pelo teclado, sim */
  const parado = useRef(false);
  useEffect(() => {
    if (!anda) return;
    const t = setInterval(() => {
      const h = heroi.current;
      /* quem já desceu a lista não vê o destaque: trocar ali só faria a rolagem engasgar */
      const noTopo = (h?.parentElement?.scrollTop ?? 0) < 40;
      if (
        noTopo &&
        !document.hidden &&
        !h?.matches(":hover") &&
        !(parado.current && h?.contains(document.activeElement))
      )
        trocar("destaque", () => setVez((v) => v + 1));
    }, PASSO);
    return () => clearInterval(t);
  }, [anda, g?.id, tv.foco?.id, vez]);
  return {
    heroi,
    lista,
    anda,
    i: n ? (inicio + vez) % n : 0,
    parar: () => (parado.current = true),
    ir: (k: number) => trocar("destaque", () => setVez(k - inicio + n)),
    mudou: vez > 0,
  };
}
const PASSO = 6000;

/** Barra de categorias: recolhida mostra os ícones e abre com o mouse ou o controle. No telefone vira uma faixa. */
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
  const fixa = (tv.pref.barra ?? true) || !!resto;
  const Puxador = fixa ? PanelLeftClose : PanelLeftOpen;
  return (
    <aside className={"lateral" + (fixa ? "" : " fina")}>
      {!resto && (
        <button
          type="button"
          className="puxador f"
          aria-pressed={fixa}
          onClick={(e) => {
            tv.mudar({ barra: !fixa });
            e.currentTarget.blur();
          }}
        >
          <Puxador aria-hidden="true" />
          <span>{fixa ? "Recolher menu" : "Fixar menu"}</span>
        </button>
      )}
      <button
        type="button"
        className="procura f"
        onClick={() => {
          tv.irTela("busca");
          setTimeout(() => document.querySelector<HTMLElement>(".v-busca input")?.focus(), 120);
        }}
      >
        <Search aria-hidden="true" />
        <span>Buscar no catálogo</span>
      </button>
      {tela === "series" && serieAberta(sel) && (
        <button type="button" className="procura f" onClick={() => tv.setCat("series", "")}>
          <ArrowLeft aria-hidden="true" />
          <span>Todas as séries</span>
        </button>
      )}
      <Filtros
        rotulo="Categorias"
        classe="categorias"
        itens={gs.map((x) => {
          if (!x.id) return { id: "", nome: x.nome, Icone: LayoutGrid };
          const m = MARCAS[x.id.startsWith("temp:") ? "series" : x.id.replace(/-vivo$/, "")];
          return {
            id: x.id,
            nome: x.nome,
            conta: x.itens.length,
            Icone: m?.[0] ?? LayoutGrid,
            tinta: m?.[1] ?? "var(--ac)",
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
/** A categoria escolhida. Se ela for curta, as seguintes completam a tela, menos nas pessoais. */
function Grade({ g, gs }: { g: Grupo; gs: Grupo[] }) {
  const blocos = [g];
  let n = g.itens.length;
  for (const x of gs.slice(gs.indexOf(g) + 1)) {
    if (n >= 12 || PESSOAIS.includes(g.id)) break;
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

/** Uma fileira por categoria, que corre para o lado. O nome abre a categoria inteira. */
function Fileiras({ tela, gs }: { tela: Tela; gs: Grupo[] }) {
  const tv = useTv();
  return (
    <div className="corrida fileiras rola">
      {gs.map((g, k) => (
        <Fragment key={g.id}>
          <section
            className={
              (g.id === "mais" ? "top" : g.id === "favoritos" ? "redondos" : "") +
              (g.itens.every((x) => x.tipo === "filme") ? " cartazes" : "")
            }
            /* guarda de que fileira o canal saiu: nos favoritos, o próximo também é um favorito */
            onClickCapture={() => tv.setCat("fila", g.id)}
          >
            <h2 className="titulo">
              {/* sem a classe "f": no controle remoto as categorias já estão na barra ao lado */}
              <button type="button" onClick={() => trocar("lista", () => tv.setCat(tela, g.id))}>
                {g.nome}
                <small>
                  Ver tudo ({g.itens.length}) <ChevronRight />
                </small>
              </button>
            </h2>
            <Fila g={{ ...g, itens: g.itens.slice(0, POR_FILEIRA) }} desde={k * POR_FILEIRA} />
          </section>
          {k === 0 && tela === "inicio" && <AgoraNaTv />}
        </Fragment>
      ))}
    </div>
  );
}
const POR_FILEIRA = 18;

/** As próximas atrações do destaque, como telas em fila: a da frente é a do texto. */
function Baralho({ c, lista }: { c: Canal; lista: Canal[] }) {
  const i = lista.findIndex((x) => x.id === c.id);
  const n = lista.length;
  const cartas = [c];
  for (let k = 1; k < Math.min(n, 4); k++) {
    const x = lista[(i + k) % n]!;
    if (!cartas.includes(x)) cartas.push(x);
  }
  /* quem acabou de sair da frente vai embora pela esquerda */
  const saiu = i >= 0 && n > 4 ? lista[(i - 1 + n) % n] : undefined;
  return (
    <div className="baralho" aria-hidden="true">
      {c.logo && (
        <img className="aura" key={c.id} src={imagem(c.logo)} alt="" referrerPolicy="no-referrer" />
      )}
      {[...cartas, ...(saiu ? [saiu] : [])].map((x) => {
        const cena = ehClipe(x) ? x.logo?.replace("mqdefault", "hq720") : undefined;
        return (
          <span
            key={x.id}
            className={
              "placa " +
              (x === saiu ? "saiu" : "p" + cartas.indexOf(x)) +
              (x.tipo === "filme" ? " em-pe" : "")
            }
            style={pintar(x)}
          >
            <Figura c={cena && x.altura ? { ...x, logo: cena } : x} nome ja />
          </span>
        );
      })}
    </div>
  );
}

/** Quadro ao lado do texto: o vídeo que toca ou a marca do canal. */
function Quadro({ c }: { c: Canal }) {
  const tv = useTv();
  if (tv.atual && !tv.flutuando) return <Previa vazio="" />;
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
  /* sem categoria escolhida, a tela é uma vitrine: um destaque de cada categoria e uma fileira para cada uma */
  const comuns = gs.filter((x) => !PESSOAIS.includes(x.id));
  const tudo: Grupo | undefined =
    comuns.length > 1 && !serieAberta(tv.cats[tela])
      ? { id: "", nome: "Tudo", itens: [...new Set(comuns.map((x) => x.itens[0]!))] }
      : undefined;
  const g = gs.find((x) => x.id === tv.cats[tela]) ?? tudo ?? comuns[0];
  const vitrine = !!tudo && g === tudo;
  const vez = useVez(g);
  const dedo = useRef([0, 0]);
  const comVideo = !!tv.atual && !tv.flutuando;
  const { encolhida, mudar } = useEncolher(vez.heroi, comVideo);
  /* com vídeo quem rola é a lista, sem ele é a tela toda: o cartão escolhido continua à vista na troca */
  useLayoutEffect(() => {
    const a = document.activeElement;
    if (a?.closest(".corrida")) a.scrollIntoView({ block: "center", behavior: "instant" });
  }, [comVideo]);
  const { aviso } = tv;
  useEffect(() => {
    if (!comVideo || encolhida || !emPe() || !ehCelular() || ler("dica-encolher", false)) return;
    const t = setTimeout(() => {
      gravar("dica-encolher", true);
      aviso("Arraste o vídeo para cima para ver mais canais");
    }, 2500);
    return () => clearTimeout(t);
  }, [comVideo, encolhida, aviso]);
  if (!g) return <SemCanais />;
  /* com vídeo na miniatura, o texto ao lado é sempre o do que está tocando */
  const c =
    tv.atual ||
    (vez.mudou && vez.lista[vez.i]) ||
    gs.flatMap((x) => x.itens).find((x) => x.id === tv.foco?.id) ||
    g.itens[0]!;
  const porta = vitrine || (comuns.length === 1 && g === comuns[0] && !serieAberta(tv.cats[tela]));
  const grande = porta && (!tv.atual || tv.flutuando);
  /* no telefone, arrastar o destaque para o lado passa de um canal ao outro */
  const passar = (e: TouchEvent) => {
    const t = e.changedTouches[0]!;
    const [x, y] = [t.clientX - dedo.current[0]!, t.clientY - dedo.current[1]!];
    const n = vez.lista.length;
    if (vez.anda && Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(y))
      vez.ir((vez.i + (x < 0 ? 1 : n - 1)) % n);
  };
  return (
    <div className="quadro">
      <Lateral tela={tela} gs={tudo ? [tudo, ...gs] : gs} sel={g.id} />
      <section className="miolo rola">
        <section
          className={"heroi" + (grande ? " grande" : "") + (encolhida ? " encolhida" : "")}
          ref={vez.heroi}
          onKeyUp={vez.parar}
          onTouchStart={(e) => {
            const t = e.touches[0]!;
            dedo.current = [t.clientX, t.clientY];
          }}
          onTouchEnd={passar}
          onClickCapture={(e) => {
            /* pequeno, o toque no vídeo o traz de volta; grande, abre a tela cheia */
            const alvo = e.target as Element;
            if (!encolhida || !emPe() || !alvo.closest("#previa") || alvo.closest("button")) return;
            e.stopPropagation();
            mudar(false);
          }}
          style={pintar(c)}
        >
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
          {grande ? <Baralho c={c} lista={vez.lista} /> : <Quadro c={c} />}
          {comVideo && (
            <button
              type="button"
              className="puxar"
              tabIndex={-1}
              aria-label={encolhida ? "Aumentar o vídeo" : "Encolher o vídeo"}
              onClick={() => mudar(!encolhida)}
            >
              {encolhida ? <ChevronDown /> : <ChevronUp />}
            </button>
          )}
        </section>
        {vitrine ? <Fileiras tela={tela} gs={gs} /> : <Grade g={g} gs={gs} />}
      </section>
    </div>
  );
}
const PESSOAIS = ["novos", "favoritos", "recentes"];
/** Mais assistidos, novidades, favoritos e vistos por último entram como categorias quando existem. */
function comPessoais(tela: Tela, gs: Grupo[], tv: Tv): Grupo[] {
  const daqui = new Map(gs.flatMap((x) => x.itens).map((c) => [c.id, c]));
  /* na lista de séries, o episódio visto vale pela capa da série */
  const daSerie = (id: string) => {
    const serie = tela === "series" && tv.visiveis.find((c) => c.id === id)?.serie;
    return serie ? daqui.get(idSerie(serie)) : undefined;
  };
  const pegar = (id: string, nome: string, ids: string[]): Grupo[] => {
    const itens = [...new Set(ids.map((x) => daqui.get(x) ?? daSerie(x)))]
      .filter((c): c is Canal => !!c)
      .slice(0, id === "mais" ? 12 : undefined);
    return itens.length && tela !== "radio" ? [{ id, nome, itens }] : [];
  };
  const mais = pegar("mais", "Mais assistidos", tv.mais);
  const novos = pegar(
    "novos",
    "Novidades",
    novidades(tv.visiveis).map((c) => c.id),
  );
  if (tv.formato !== "fileiras") return [...mais, ...novos, ...gs];
  return [
    ...mais,
    ...novos,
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
  const gs = comPessoais("inicio", gruposDe("inicio", tv.db, tv.visiveis), tv);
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
          <Assinatura />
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
      <Assinatura />
    </div>
  );
}
