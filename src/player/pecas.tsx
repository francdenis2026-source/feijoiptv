/* Peças usadas em várias telas. */
import { BotaoTransmitir } from "./TransmissaoTv";
import { trocar } from "./movimento";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Square,
  type LucideIcon,
  ShieldCheck,
  Captions,
  Languages,
} from "lucide-react";
import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { sobreIdiomas } from "./idiomas";
import { abrirIdiomas, temIdiomas } from "./telas/EscolhaIdioma";
import { ehClipe, ehNovo, subtitulo, useTv, type Grupo, type Tv } from "./contexto";
import { focar } from "./foco";
import { aquecer, Motor, useMotor, useRecado, type Estado } from "./motor";
import { foto } from "./skins";
import { imagem } from "./sitio";
import { noAplicativo, useTelaCheia } from "./tela-cheia";
import type { Canal } from "./tipos";
import { animar, type Estilo } from "./visual";

const HASTE =
  "M17 84V38Q17 11 44 11H83.5Q88 11 85.6 15L78.6 27Q77 30 73.5 30H45Q36 30 36 39V84Q36 89 31 89H22Q17 89 17 84z";
const TOCAR = "M52 46.5L79 62L52 77.5z";
/** A marca: o F é uma fita de cinema dobrada, e o braço do meio é o botão de tocar.
    `fundo` põe a marca no quadrado escuro do ícone; `traca` deixa a abertura desenhar o F. */
export function Simbolo({ fundo = true, traca }: { fundo?: boolean; traca?: boolean }) {
  const id = useId().replace(/\W/g, "");
  const cor = (k: string) => `url(#${id}${k})`;
  return (
    <svg viewBox={fundo ? "0 0 100 100" : "14 8 76 84"} aria-hidden="true">
      <defs>
        <radialGradient id={id + "k"} cx=".3" cy=".12" r="1.1">
          <stop stopColor="#4a1220" />
          <stop offset=".45" stopColor="#1c0a12" />
          <stop offset="1" stopColor="#08060b" />
        </radialGradient>
        <linearGradient
          id={id + "b"}
          gradientUnits="userSpaceOnUse"
          x1="17"
          y1="38"
          x2="88"
          y2="14"
        >
          <stop stopColor="#f0263a" />
          <stop offset=".45" stopColor="#ff7a45" />
          <stop offset="1" stopColor="#ff8a4c" />
        </linearGradient>
        <linearGradient id={id + "h"} gradientUnits="userSpaceOnUse" x1="0" y1="38" x2="0" y2="89">
          <stop stopColor="#c9102c" />
          <stop offset="1" stopColor="#f0263a" />
        </linearGradient>
        <linearGradient
          id={id + "s"}
          gradientUnits="userSpaceOnUse"
          x1="24"
          y1="36"
          x2="31"
          y2="58"
        >
          <stop stopColor="#7d0a22" stopOpacity=".85" />
          <stop offset="1" stopColor="#7d0a22" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id={id + "p"}
          gradientUnits="userSpaceOnUse"
          x1="50"
          y1="42"
          x2="74"
          y2="80"
        >
          <stop stopColor="#ffe27a" />
          <stop offset=".5" stopColor="#ffc23d" />
          <stop offset="1" stopColor="#ff8f1c" />
        </linearGradient>
        <clipPath id={id + "c"}>
          <path d={HASTE} />
        </clipPath>
        {traca && (
          <mask id={id + "m"} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
            <path
              className="traco"
              pathLength="1"
              d="M26.5 92V39Q26.5 20.5 45 20.5H92"
              fill="none"
              stroke="#fff"
              strokeWidth="26"
            />
          </mask>
        )}
      </defs>
      {fundo && <rect width="100" height="100" rx="23" fill={cor("k")} />}
      <g transform={fundo ? "translate(50 50) scale(.7) translate(-52 -50)" : undefined}>
        <g mask={traca ? cor("m") : undefined}>
          <g clipPath={cor("c")}>
            <rect x="17" y="30" width="19" height="60" fill={cor("h")} />
            <rect x="17" y="30" width="19" height="34" fill={cor("s")} />
            <path d="M10 0H100V31H45Q36 31 36 36L17 46.5H10z" fill={cor("b")} />
          </g>
        </g>
        <path
          className="tocar-marca"
          d={TOCAR}
          fill={cor("p")}
          stroke={cor("p")}
          strokeWidth="10"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
/** "FeijoFlix" vira Feijo + Flix. */
export function partesDoNome(n: string): [string, string] {
  const m = /^(.+[a-zà-ú])([A-Z].*)$/.exec(n) ?? /^(.+ )(\S+)$/.exec(n);
  return m ? [m[1]!, m[2]!] : [n, ""];
}
/** Leva ao início: com `ao`, dentro do player; com `href`, vindo de outra página. */
export function Marca({
  nome,
  dev,
  ao,
  href,
}: {
  nome: string;
  /** Quem desenvolveu, em letra miúda embaixo do nome. */
  dev?: string;
  ao?: () => void;
  href?: string;
}) {
  const [a, b] = partesDoNome(nome);
  const dentro = (
    <>
      <Simbolo fundo={false} />
      <span>
        {a}
        <b>{b}</b>
        {dev && <small>por {dev}</small>}
      </span>
    </>
  );
  const rotulo = `${nome}, ir para o início`;
  if (ao)
    return (
      <button type="button" className="marca f" aria-label={rotulo} title="Início" onClick={ao}>
        {dentro}
      </button>
    );
  if (href)
    return (
      <a className="marca" href={href} aria-label={rotulo} title="Início">
        {dentro}
      </a>
    );
  return <div className="marca">{dentro}</div>;
}

export function BotaoTelaCheia({ grande = false }: { grande?: boolean }) {
  const tv = useTv();
  const cheia = useTelaCheia();
  if (noAplicativo()) return null;
  const texto = cheia ? "Sair da tela cheia" : "Tela cheia";
  const Icone = cheia ? Minimize : Maximize;
  return (
    <button
      type="button"
      className={"icone f telacheia" + (grande ? " grande" : "")}
      aria-label={texto}
      title={texto}
      onClick={tv.telaCheia}
    >
      <Icone />
    </button>
  );
}
/** Entrada discreta do administrador. */
export const IrAoPainel = ({ grande = false }: { grande?: boolean }) =>
  noAplicativo() ? null : (
    <a
      className={"icone f discreto" + (grande ? " grande" : "")}
      href="/painel"
      aria-label="Painel do administrador"
      title="Painel do administrador"
    >
      <ShieldCheck />
    </a>
  );
export function BotaoIcone({
  Icone,
  texto,
  ligado,
  ao,
  id,
}: {
  Icone: LucideIcon;
  texto: string;
  ligado?: boolean;
  ao: () => void;
  id?: string;
}) {
  return (
    <button
      type="button"
      id={id}
      className={"acao f" + (ligado ? " ligado" : "")}
      aria-label={texto}
      aria-pressed={ligado}
      onClick={ao}
    >
      <span className="bola">
        <Icone />
      </span>
      <small>{texto}</small>
    </button>
  );
}

/** Barrinhas que mostram o que está tocando. */
export function Tocando({ parado = false }: { parado?: boolean }) {
  return (
    <span className={"eq" + (parado ? " parado" : "")} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/** Fileira de filtros com o marcador que desliza até o escolhido. */
export function Filtros<T extends string>({
  itens,
  sel,
  ao,
  perto,
  rotulo,
  classe = "filtros",
}: {
  itens: { id: T; nome: string; Icone?: LucideIcon; conta?: number; tinta?: string }[];
  sel: T;
  ao: (id: T) => void;
  /** O mouse ou o foco chegou nesta opção. */
  perto?: (id: T) => void;
  rotulo: string;
  classe?: string;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [marca, setMarca] = useState<CSSProperties>({ opacity: 0 });
  const antes = useRef<{ sel: T; topo: number } | null>(null);
  useLayoutEffect(() => {
    const parada = antes.current?.sel === sel;
    /* entrou ou saiu uma opção acima da escolhida: a lista fica parada sob os olhos */
    const c = caixa.current;
    const ativa = c?.querySelector<HTMLElement>(".ativa");
    if (c && ativa) {
      const a = antes.current;
      const topo = ativa.offsetTop;
      if (a?.sel === sel && a.topo !== topo && c.scrollTop > 0)
        c.scrollTo({ top: c.scrollTop + topo - a.topo, behavior: "instant" });
      antes.current = { sel, topo };
    }
    const medir = () => {
      const e = caixa.current?.querySelector<HTMLElement>(".ativa");
      if (e)
        setMarca({
          width: e.offsetWidth,
          height: e.offsetHeight,
          transform: `translate(${e.offsetLeft}px,${e.offsetTop}px)`,
          /* a escolha é a mesma, só mudou de lugar: a marca não passeia pelas outras */
          ...(parada ? { transition: "none" } : {}),
        });
      else setMarca({ opacity: 0 });
    };
    medir();
    const o = new ResizeObserver(medir);
    if (caixa.current) o.observe(caixa.current);
    void document.fonts.ready.then(medir);
    return () => o.disconnect();
  }, [sel, itens.length]);
  return (
    <div
      className={classe + " rola"}
      ref={caixa}
      data-trava="1"
      data-grupo
      role="group"
      aria-label={rotulo}
    >
      <span className="marcador" style={marca} />
      {itens.map((o) => (
        <button
          type="button"
          key={o.id}
          className={"filtro f" + (o.id === sel ? " ativa" : "")}
          aria-pressed={o.id === sel}
          title={o.nome}
          onClick={(e) => {
            ao(o.id);
            /* com o mouse, a coluna não anda: só a faixa do telefone e o controle remoto centralizam */
            const c = caixa.current;
            if (e.detail === 0 || (c && c.scrollWidth > c.clientWidth + 2)) focar(e.currentTarget);
            else e.currentTarget.focus({ preventScroll: true });
          }}
          {...(perto
            ? { onPointerEnter: () => perto(o.id), onFocus: () => perto(o.id) }
            : undefined)}
        >
          {o.Icone && (
            <o.Icone style={o.tinta ? ({ "--tinta": o.tinta } as CSSProperties) : undefined} />
          )}
          <span>{o.nome}</span>
          {o.conta != null && <small>{o.conta}</small>}
        </button>
      ))}
    </div>
  );
}

const canais = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Mistura duas cores: k = 1 é a primeira, k = 0 é a segunda. */
const misturar = (a: string, b: string, k: number) => {
  const y = canais(b);
  return `rgb(${canais(a)
    .map((v, i) => Math.round(v * k + y[i]! * (1 - k)))
    .join(",")})`;
};
const TONS = ["#1d2436", "#12302f", "#331a33", "#1a2550", "#17303f"];
/** Cores da emissora: `--cor` atrás do logotipo, `--tom` na luz e `--fim` no fundo do destaque. */
export const pintar = (c: Canal) => {
  const tom = c.tom ?? c.cor ?? TONS[c.numero % TONS.length]!;
  const cor = c.cor ?? (c.logo ? (c.escuro ? "#23283a" : "#e6e9ee") : tom);
  /* logotipo com fundo próprio pede a cor exata; os outros dividem dois fundos só, um claro e um escuro */
  const claro = canais(cor).reduce((s, v) => s + v, 0) > 460;
  const fundo = c.cheia ? cor : claro ? "#e6e9ee" : misturar(cor, "#171c29", 0.5);
  return {
    "--cor": fundo,
    "--tom": tom,
    "--fim": misturar(tom, "#0b0e16", 0.5),
  } as CSSProperties;
};
const COMUNS = /^(tv|rádio|radio|web|fm|am|canal|rede|hd|d[aeo]s?|e)$/i;
/** "Boas Novas FM" vira "BN"; "P8 Rio Branco" vira "P8". */
const sigla = (nome: string) => {
  const p = nome.replace(/[^a-z\u00c0-\u024f\d\s]/gi, "").split(/\s+/);
  const w = p.filter((x) => x && !COMUNS.test(x));
  if (!w.length) return p[0] ?? "";
  if (w[0]!.length <= 3 || (w.length === 1 && w[0]!.length <= 7)) return w[0]!;
  return w
    .slice(0, 2)
    .map((x) => x[0]!.toUpperCase())
    .join("");
};

/** Logotipo ou capa; sem imagem, as iniciais do canal (ou o título, se for filme). */
export function Figura({
  c,
  nome = false,
  ja = false,
}: {
  c: Canal;
  nome?: boolean;
  /** Está à vista assim que a tela abre: não espera a rolagem para baixar. */
  ja?: boolean;
}) {
  const [falhou, setFalhou] = useState("");
  if (!c.logo || falhou === c.logo)
    return <span className="letreiro">{nome || c.tipo === "filme" ? c.nome : sigla(c.nome)}</span>;
  return (
    <img
      src={imagem(c.logo)}
      alt=""
      loading={ja ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      className={c.tipo === "filme" || ehClipe(c) ? "poster" : "logo" + (c.cheia ? " cheia" : "")}
      onError={() => setFalhou(c.logo ?? "")}
    />
  );
}
const atraso = (i: number) => ({ "--i": Math.min(i, 14) }) as CSSProperties;

/* O segundo clique vale pela posição do mouse: ao tocar, a tela pode se mexer embaixo dele. */
let anterior: { em: number; x: number; y: number; abre: () => void } | null = null;
/** Se este clique for o segundo de um par, abre em tela cheia. */
function segundo(e: { timeStamp: number; clientX: number; clientY: number }) {
  const a = anterior;
  if (!a || e.timeStamp - a.em > 450 || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 30)
    return false;
  anterior = null;
  a.abre();
  return true;
}
/* No começo da passagem, o navegador entrega o clique à página em vez de entregar ao cartão. */
const solto = (e: globalThis.MouseEvent) => {
  if (e.target === document.documentElement) segundo(e);
};
/** Um clique toca na miniatura, dois abrem em tela cheia. No controle remoto, OK abre direto. */
function clicar(e: MouseEvent, c: Canal, tv: Tv, ao?: (c: Canal) => void) {
  if (e.detail === 0) return (ao ?? tv.abrir)(c);
  if (segundo(e)) return;
  const este = { em: e.timeStamp, x: e.clientX, y: e.clientY, abre: () => tv.abrirCheio(c) };
  anterior = este;
  if (ao) return ao(c);
  if (tv.atual?.id === c.id || c.tipo === "site") return tv.prever(c);
  document.addEventListener("click", solto);
  /* se o segundo clique chegou antes da passagem, a tela cheia já abriu e este não vale mais */
  trocar("destaque", () => {
    if (anterior === este) tv.prever(c);
  });
}

/** O coração do cartão. No controle remoto, a tecla amarela faz o mesmo. */
function Amar({ c, agora, favorito }: Pick<Item, "c" | "agora" | "favorito">) {
  const [mexeu, setMexeu] = useState(false);
  return (
    <span
      className={
        "amar" + (favorito ? " ligado" : "") + (mexeu ? (favorito ? " bate" : " solta") : "")
      }
      title={favorito ? "Tirar dos favoritos" : "Favoritar"}
      onClick={(e) => {
        e.stopPropagation();
        setMexeu(true);
        agora.current.favoritar(c);
      }}
    >
      <Heart {...(favorito ? { role: "img", "aria-label": "Favorito" } : {})} />
    </span>
  );
}

interface Item {
  c: Canal;
  i: number;
  ao?: (c: Canal) => void;
  /** O estado mais novo, para usar nos cliques sem redesenhar o cartão a cada mudança dele. */
  agora: RefObject<Tv>;
  tocando: boolean;
  favorito: boolean;
}
/** A tela tem centenas de cartões e o destaque muda sozinho: cada cartão só se redesenha quando ele mesmo muda. */
function leve(Desenho: ComponentType<Item>) {
  const Fixo = memo(Desenho);
  return function Leve(p: Pick<Item, "c" | "i" | "ao">) {
    const tv = useTv();
    const agora = useRef(tv);
    agora.current = tv;
    return (
      <Fixo
        {...p}
        agora={agora}
        tocando={tv.atual?.id === p.c.id}
        favorito={tv.favoritos.includes(p.c.id)}
      />
    );
  };
}
function useEventos(c: Canal, agora: RefObject<Tv>) {
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);
  return {
    "data-canal": c.id,
    onFocus: () => {
      aquecer(c);
      agora.current.setFoco(c);
    },
    onPointerDown: () => aquecer(c),
    onMouseEnter: () => {
      aquecer(c);
      espera.current = setTimeout(() => {
        const tv = agora.current;
        if (tv.atual || tv.foco?.id === c.id) tv.setFoco(c);
        else trocar("destaque", () => tv.setFoco(c));
      }, 140);
    },
    onMouseLeave: () => clearTimeout(espera.current),
  };
}
/** Marca discreta de canal com legenda ou com mais de um áudio. */
export function SeloIdioma({ c }: { c: Canal }) {
  const s = sobreIdiomas(c);
  if (!s) return null;
  return (
    <span className="selo-idioma" title={s.texto}>
      {s.selo && (
        <>
          <Captions aria-hidden="true" />
          {s.selo}
        </>
      )}
      {(c.audios?.length ?? 0) > 1 && <Languages aria-hidden="true" />}
      <span className="so-leitor">{s.texto}</span>
    </span>
  );
}
const ANDAMENTO: Partial<Record<Estado, string>> = {
  tocando: "Tocando agora",
  pausado: "Pausado",
  erro: "Não abriu",
};
/** Só o cartão que está tocando acompanha o vídeo. */
function Andamento({ texto = true }: { texto?: boolean }) {
  const { estado } = useMotor();
  const eq = <Tocando parado={estado !== "tocando"} />;
  return texto ? (
    <span className="no-ar">
      {eq}
      {ANDAMENTO[estado] ?? "Abrindo"}
    </span>
  ) : (
    eq
  );
}
export const Cartao = leve(function Cartao({ c, i, ao, agora, tocando, favorito }) {
  const eventos = useEventos(c, agora);
  return (
    <button
      type="button"
      className={"cartao f" + (c.tipo === "filme" ? " filme" : "") + (tocando ? " tocando" : "")}
      style={atraso(i)}
      onClick={(e) => clicar(e, c, agora.current, ao)}
      {...eventos}
    >
      <span className="capa" style={pintar(c)}>
        <Figura c={c} ja={i < 18} />
        {c.tipo === "tv" && c.numero > 0 && (
          <span className="numero-guia">{String(c.numero).padStart(3, "0")}</span>
        )}
        <span className="vidro">
          <Play />
        </span>
        {ehNovo(c) && <span className="novo">Novo</span>}
      </span>
      <span className="nome" title={c.nome}>
        {c.nome}
      </span>
      <span className="sub">
        {tocando ? (
          <Andamento />
        ) : (
          <>
            <SeloIdioma c={c} />
            {subtitulo(c)}
          </>
        )}
      </span>
      <Amar c={c} agora={agora} favorito={favorito} />
    </button>
  );
});
export const Linha = leve(function Linha({ c, i, ao, agora, tocando, favorito }) {
  const eventos = useEventos(c, agora);
  return (
    <button
      type="button"
      className={"linha f" + (tocando ? " tocando" : "")}
      style={atraso(i)}
      onClick={(e) => clicar(e, c, agora.current, ao)}
      {...eventos}
    >
      <span className="num">
        {tocando ? (
          <Andamento texto={false} />
        ) : (
          <>
            <span>{c.numero}</span>
            <Play />
          </>
        )}
      </span>
      <span className="placa" style={pintar(c)} aria-hidden="true">
        <Figura c={c} />
      </span>
      <span className="nome" title={c.nome}>
        {c.nome}
      </span>
      {ehNovo(c) && <span className="novo">Novo</span>}
      <Amar c={c} agora={agora} favorito={favorito} />
      <span className="sub">
        <SeloIdioma c={c} />
        {subtitulo(c)}
      </span>
    </button>
  );
});

/** Fileira que desliza para os lados, com setas no computador. */
/** `desde` conta os cartões de cima: só os primeiros da tela baixam a figura na hora. */
export function Fila({ g, ao, desde = 0 }: { g: Grupo; ao?: (c: Canal) => void; desde?: number }) {
  const r = useRef<HTMLDivElement>(null);
  const [pontas, setPontas] = useState([true, true]);
  const medir = () => {
    const e = r.current;
    /* no toque não há setas: medir a cada passo do dedo só pesaria na rolagem */
    if (e && matchMedia("(any-hover: hover)").matches) {
      const a = e.scrollLeft < 8;
      const b = e.scrollLeft + e.clientWidth > e.scrollWidth - 8;
      setPontas((p) => (p[0] === a && p[1] === b ? p : [a, b]));
    }
  };
  useEffect(() => {
    medir();
    const o = new ResizeObserver(medir);
    if (r.current) o.observe(r.current);
    return () => o.disconnect();
  }, [g.id, g.itens.length]);
  const andar = (d: number) => r.current?.scrollBy({ left: d * r.current.clientWidth * 0.8 });
  return (
    <div className="fila-caixa">
      <div className="fila rola" ref={r} data-trava="1" key={g.id} onScroll={medir}>
        {g.itens.map((c, i) => (
          <Cartao key={c.id} c={c} i={desde + i} {...(ao ? { ao } : {})} />
        ))}
      </div>
      {!pontas[0] && (
        <button
          type="button"
          className="seta esq"
          tabIndex={-1}
          aria-label="Anteriores"
          onClick={() => andar(-1)}
        >
          <ChevronLeft />
        </button>
      )}
      {!pontas[1] && (
        <button
          type="button"
          className="seta dir"
          tabIndex={-1}
          aria-label="Próximos"
          onClick={() => andar(1)}
        >
          <ChevronRight />
        </button>
      )}
    </div>
  );
}

/** Por cima do vídeo pequeno: diz que o canal está abrindo e, se ele não abrir, o que fazer. */
export function NoAr() {
  const tv = useTv();
  const { estado } = useMotor();
  const recado = useRecado();
  const c = tv.atual;
  if (!c || c.tipo === "radio") return null;
  if (estado === "carregando")
    return (
      <div className="espera" role="status">
        <LoaderCircle className="gira" />
        {recado}
      </div>
    );
  if (estado !== "erro") return null;
  return (
    <div className="caiu" data-trava="1" onClick={(e) => e.stopPropagation()}>
      <p role="alert">
        <b>{c.nome}</b> {c.geo ? "só abre no Brasil ou está fora do ar" : "não abriu agora"}
      </p>
      <span>
        <button type="button" className="bt pri f" onClick={() => tv.tocarAqui(c)}>
          Tentar de novo
        </button>
        <button type="button" className="bt f" onClick={() => tv.vizinho(1)}>
          {c.tipo === "filme" ? "Próximo filme" : "Próximo canal"}
        </button>
      </span>
    </div>
  );
}

/** O lugar do vídeo dentro do guia. Fica transparente: o vídeo de verdade está atrás. */
export function Previa({ vazio }: { vazio: string }) {
  const tv = useTv();
  const { estado, idiomas, naTv } = useMotor();
  const toca = estado === "tocando" || estado === "carregando";
  if (!tv.atual || tv.flutuando)
    return (
      <div className="previa sem">
        <Foto nome={vazio} />
        <p>{tv.cfg.frase}</p>
      </div>
    );
  return (
    <div
      className="previa"
      id="previa"
      title="Abrir em tela cheia"
      onClick={() => tv.atual && tv.abrirCheio(tv.atual)}
    >
      <NoAr />
      {/* os botões não abrem a tela cheia, que é o clique no resto do quadro */}
      <div className="legenda" data-trava="1" onClick={(e) => e.stopPropagation()}>
        <Tocando parado={estado !== "tocando"} />
        <b>
          {naTv ? "Na TV · " : ""}
          {tv.atual.nome}
        </b>
        <button
          type="button"
          className="icone f"
          aria-label={toca ? "Pausar" : "Continuar"}
          title={toca ? "Pausar" : "Continuar"}
          onClick={Motor.alternar}
        >
          {toca ? <Pause /> : <Play />}
        </button>
        <button
          type="button"
          className="icone f"
          aria-label="Parar"
          title="Parar"
          onClick={tv.parar}
        >
          <Square />
        </button>
        {temIdiomas(idiomas) && (
          <button
            type="button"
            className="icone f"
            aria-label="Áudio e legenda"
            title="Áudio e legenda"
            onClick={() => abrirIdiomas(tv)}
          >
            <Captions />
          </button>
        )}
        <BotaoTransmitir />
        {Motor.web() && !naTv && tv.atual.tipo !== "radio" && (
          <button
            type="button"
            className="icone f so-em-pe"
            aria-label="Miniatura"
            title="Assistir em miniatura"
            onClick={tv.miniatura}
          >
            <PictureInPicture2 />
          </button>
        )}
      </div>
    </div>
  );
}
export function Foto({ nome, cena }: { nome: string; cena?: string | undefined }) {
  const u = cena ?? foto(nome);
  return <div className="foto" key={u} style={{ backgroundImage: `url(${u})` }} />;
}
export function Animacao({
  estilo,
  cores,
  demo,
}: {
  estilo: Estilo;
  cores: string[];
  demo?: boolean;
}) {
  const r = useRef<HTMLCanvasElement>(null);
  const vivo = useRef({ estilo, cores });
  vivo.current = { estilo, cores };
  useEffect(
    () =>
      r.current
        ? animar(
            r.current,
            () => vivo.current.estilo,
            () => vivo.current.cores,
            demo,
          )
        : undefined,
    [demo],
  );
  return <canvas ref={r} aria-hidden="true" />;
}
export function Vazio({
  Icone,
  titulo,
  children,
}: {
  Icone: LucideIcon;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <div className="vazio">
      <Icone />
      <h2>{titulo}</h2>
      <p>{children}</p>
    </div>
  );
}
