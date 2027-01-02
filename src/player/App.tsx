/* O player: escolhe a tela, manda no vídeo e escuta teclado e controle remoto. */
import {
  Baby,
  Cast,
  ChevronDown,
  Clapperboard,
  LockOpen,
  MonitorPlay,
  Expand,
  PanelsTopLeft,
  Pause,
  Info as InfoIcone,
  Maximize,
  Palette,
  PictureInPicture2,
  ShieldCheck,
  Play,
  Radio as IconeRadio,
  Search,
  Shuffle,
  Square,
  Tv as IconeTv,
  Heart,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  Contexto,
  capasDe,
  ehCapa,
  episodiosDe,
  gruposDe,
  idTemporada,
  maisAssistidos,
  novidades,
  paraKids,
  serieAberta,
  telaDe,
  type Dialogo,
  type Pref,
  type Tela,
  useTv,
  type Tv,
} from "./contexto";
import { camada, focar, focarPrimeiro, mover, type Direcao } from "./foco";
import { Motor, useMotor, type Area } from "./motor";
import { ligarMovimento } from "./movimento";
import {
  ativado,
  sairDaConta,
  gravar,
  iniciar,
  ler,
  Nucleo,
  quemUsa,
  buscarLicenca,
  Chegada,
  levarAoSafari,
  licenca,
  ORIGINAL,
  buscarCatalogo,
  type Motivo,
  type Ordem,
} from "./nucleo";
import { apresentarCanaisMagostream } from "./busca-canais";
import { ligarPulso } from "./pulso";
import {
  Animacao,
  BotaoTelaCheia,
  Figura,
  Filtros,
  IrAoPainel,
  Marca,
  pintar,
  Tocando,
} from "./pecas";
import { skinDe } from "./skins";
import { ligarOffline } from "./offline";
import { Abertura } from "./telas/Abertura";
import { Aparencia } from "./telas/Aparencia";
import { Ativacao } from "./telas/Ativacao";
import { Busca, Favoritos } from "./telas/Busca";
import { Filmes, Inicio, Series } from "./telas/Inicio";
import { ListaCanais } from "./telas/ListaCanais";
import { Flutuante } from "./telas/Flutuante";
import { Pin, temPin } from "./telas/Pin";
import { Radio } from "./telas/Radio";
import { Controles, Reprodutor } from "./telas/Reprodutor";
import { Sobre } from "./telas/Sobre";
import {
  alternarTelaCheia,
  emTelaCheia,
  entrarTelaCheia,
  deitar,
  ehCelular,
  ehTv,
  emPe,
  noAplicativo,
  podeTelaCheia,
  telaCheiaNoPrimeiroToque,
} from "./tela-cheia";
import type { Canal } from "./tipos";
import { useFavoritos } from "./favoritos";
import "./player.css";
import "./quadro.css";
import "./arte.css";
import "./refino.css";
import "./guia.css";
import { abrirTransmissao, BotaoTransmitir } from "./TransmissaoTv";
import { prazo, resumoDaConta } from "./licenca";

const TELAS: { id: Tela; nome: string; Icone: LucideIcon }[] = [
  { id: "inicio", nome: "Início", Icone: IconeTv },
  { id: "favoritos", nome: "Favoritos", Icone: Heart },
  { id: "radio", nome: "Rádio", Icone: IconeRadio },
  { id: "filmes", nome: "Filmes", Icone: Clapperboard },
  { id: "series", nome: "Séries", Icone: MonitorPlay },
  { id: "busca", nome: "Buscar", Icone: Search },
];
const PARTES: Record<Tela, () => React.JSX.Element> = {
  inicio: Inicio,
  favoritos: Favoritos,
  radio: Radio,
  filmes: Filmes,
  series: Series,
  busca: Busca,
  aparencia: Aparencia,
  sobre: Sobre,
};

/** Um cantinho fora da tela: o som continua sem a imagem. */
const ESCONDIDO: Area = { x: -9, y: -9, w: 2, h: 2 };
const TELAS_KIDS: Tela[] = ["inicio", "favoritos", "filmes", "series", "busca"];

const MENOS = matchMedia("(prefers-reduced-motion: reduce)");
const ordem = (t: Tela) => TELAS.findIndex((x) => x.id === t);

function Relogio() {
  const [h, setH] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setH(new Date()), 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <time className="relogio">
      {h.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
    </time>
  );
}

export default function App() {
  const [fase, setFase] = useState<"abertura" | "ativar" | "guia">("abertura");
  const [db, setDb] = useState(() =>
    apresentarCanaisMagostream(ler("db", null) ?? ler("cache", null) ?? Nucleo.db, ORIGINAL),
  );
  const [tela, setTela] = useState<Tela>("inicio");
  const [cats, setCats] = useState<Record<string, string>>({});
  const [atual, setAtual] = useState<Canal | null>(null);
  const [foco, setFoco] = useState<Canal | null>(null);
  const [cheio, setCheioCru] = useState(false);
  const [lista, setLista] = useState(false);
  const [pref, setPref] = useState<Pref>(() => ler("pref", {}));
  const {
    favoritos,
    estado: estadoFavoritos,
    alternar,
  } = useFavoritos(fase === "guia", tela === "favoritos");
  const [recentes, setRecentes] = useState<string[]>(() => ler("recentes", []));
  const assistido = useRef<Record<string, number>>(ler("assistido", {}));
  const [mais, setMais] = useState(() => maisAssistidos(assistido.current));
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [recado, setRecado] = useState("");
  const [digitos, setDigitos] = useState("");
  const pontos = useRef<Record<string, number>>(ler("pontos", {}));
  const palco = useRef<HTMLDivElement>(null);
  const fundo = useRef<HTMLDivElement>(null);
  const relogios = useRef<{
    aviso?: ReturnType<typeof setTimeout>;
    dig?: ReturnType<typeof setTimeout>;
  }>({});
  const motor = useMotor();
  useEffect(ligarOffline, []);
  useEffect(() => {
    const t = setInterval(() => {
      const c = Motor.atual;
      if (!c || Motor.estado !== "tocando") return;
      assistido.current[c.id] = (assistido.current[c.id] ?? 0) + 5;
      gravar("assistido", assistido.current);
    }, 5000);
    return () => clearInterval(t);
  }, []);

  const cfg = db.config;
  const [kids, setKids] = useState(() => ler("kids", false));
  /* tudo o que o player mostra, busca, sorteia ou abre pelo número sai daqui */
  const visiveis = useMemo(
    () =>
      db.canais.filter(
        (c) =>
          !c.oculto &&
          c.tipo !== "site" &&
          (fase === "ativar" || !kids || paraKids(c)) &&
          !(
            c.id.startsWith("lista-") &&
            c.url.startsWith("http:") &&
            location.protocol === "https:" &&
            Motor.web()
          ),
      ),
    [db, kids, fase],
  );
  const skin = skinDe(pref.skin ?? cfg.skin);
  const formato = pref.formato ?? skin.formato;
  const anima = pref.anima ?? skin.anima;
  const calmo = pref.movimento ? pref.movimento === "calmo" : MENOS.matches;
  const [rumo, setRumo] = useState("");

  const aviso = useCallback((t: string) => {
    setRecado(t);
    clearTimeout(relogios.current.aviso);
    relogios.current.aviso = setTimeout(() => setRecado(""), 3200);
  }, []);
  const guardarPonto = useCallback(() => {
    const c = Motor.atual;
    if (c?.tipo !== "filme" || !Motor.dur) return;
    if (Motor.pos > 30 && Motor.pos < Motor.dur - 60) pontos.current[c.id] = Math.floor(Motor.pos);
    else delete pontos.current[c.id];
    gravar("pontos", pontos.current);
  }, []);
  const tocar = (c: Canal) => {
    guardarPonto();
    setAtual(c);
    gravar("ultimo", c.id);
    const r = [c.id, ...recentes.filter((x) => x !== c.id)].slice(0, 16);
    setRecentes(r);
    gravar("recentes", r);
    Motor.tocar(c, c.tipo === "filme" ? pontos.current[c.id] : 0);
  };
  /** Os favoritos à vista. Vazio quando a pessoa está em outra categoria. */
  const meus = () => {
    if (tela === "favoritos")
      return favoritos.flatMap(
        (id) => visiveis.find((c) => c.id === id && c.tipo !== "site") ?? [],
      );
    if (formato !== "fileiras" || (cats[tela] || cats["fila"]) !== "favoritos") return [];
    const daqui = gruposDe(tela, db, visiveis).flatMap((g) => g.itens);
    return favoritos.flatMap((id) => daqui.find((c) => c.id === id) ?? []);
  };
  const cheiaPeloClique = useRef(false);
  const setCheio = (v: boolean) => {
    setCheioCru(v);
    if (v) return;
    void deitar(false);
    /* a tela cheia que o clique duplo abriu fecha junto com o vídeo */
    if (cheiaPeloClique.current && emTelaCheia()) void alternarTelaCheia();
    cheiaPeloClique.current = false;
    guardarPonto();
    /* a ordem só muda na volta ao guia, para nada pular debaixo do dedo */
    setMais(maisAssistidos(assistido.current));
    const c = Motor.atual ?? atual;
    if (c) {
      setFoco(c);
      const t = tela === "busca" || tela === "favoritos" ? tela : telaDe(c);
      /* quem saiu da vitrine volta para ela, não para a categoria do canal */
      const vitrine = formato === "fileiras" && t === tela && !cats[t];
      const fica =
        t === "busca" || t === "favoritos" || vitrine || meus().some((x) => x.id === c.id);
      if (!fica && !((tela === "filmes" || tela === "series") && c.tipo === "tv")) {
        setTela(t);
        setCats((x) => ({ ...x, [t]: c.serie ? idTemporada(c) : c.cat }));
      }
    }
    setTimeout(() => {
      const alvo = c && document.querySelector<HTMLElement>(`[data-canal="${CSS.escape(c.id)}"]`);
      if (alvo) focar(alvo);
      else focarPrimeiro();
    }, 30);
  };
  /** Vai aos episódios, na temporada que a pessoa viu por último. */
  const abrirSerie = (capa: Canal) => {
    const eps = episodiosDe(visiveis, capa.nome);
    const visto = recentes.map((id) => eps.find((c) => c.id === id)).find((c) => c);
    const c = visto ?? eps[0];
    if (!c) return;
    setTela("series");
    setCats((x) => ({ ...x, series: idTemporada(c) }));
    setFoco(c);
    setTimeout(
      () => focar(document.querySelector<HTMLElement>(`[data-canal="${CSS.escape(c.id)}"]`)),
      60,
    );
  };
  const abrir = (c: Canal, inteira = false) => {
    if (ehCapa(c)) return abrirSerie(c);
    if (c.tipo === "site") return aviso("Este conteúdo não tem reprodução interna disponível.");
    if (atual?.id !== c.id || Motor.estado === "erro" || Motor.estado === "parado") tocar(c);
    /* com o telefone em pé, o vídeo fica em cima e o guia embaixo; a tela cheia é um botão, ou deitar o aparelho */
    if (inteira || cheio || c.tipo === "radio" || !emPe()) return setCheio(true);
    if (!["inicio", "favoritos", "filmes", "series", "busca"].includes(tela)) setTela(telaDe(c));
    if (pref.flutua) tv.mudar({ flutua: false });
  };
  const vizinho = (d: 1 | -1) => {
    if (!atual) return;
    const favs = meus();
    const l = atual.serie
      ? episodiosDe(visiveis, atual.serie)
      : favs.some((c) => c.id === atual.id)
        ? favs
        : gruposDe(telaDe(atual), db, visiveis)
            .flatMap((g) => g.itens)
            .filter((c) => c.tipo !== "site" && (atual.tipo !== "filme" || c.tipo === "filme"));
    const i = l.findIndex((c) => c.id === atual.id);
    const c = l[(i + d + l.length) % l.length];
    if (c?.id === atual.id) return aviso("Este é o único canal desta lista");
    if (c) tocar(c);
  };
  const parar = () => {
    guardarPonto();
    Motor.parar();
    setAtual(null);
    if (cheio) setCheio(false);
  };
  const flutuando = !!pref.flutua && !!atual;
  const tv: Tv = {
    db,
    cfg,
    visiveis,
    pref,
    skin,
    formato,
    anima,
    calmo,
    favoritos,
    estadoFavoritos,
    recentes,
    mais,
    pontos: pontos.current,
    atual,
    foco,
    cheio,
    tela,
    kids,
    cats,
    setFoco,
    irTela: (t) => (!kids || TELAS_KIDS.includes(t)) && setTela(t),
    setCat: (t, id) => setCats((x) => ({ ...x, [t]: id })),
    abrir,
    abrirCheio: (c) => {
      if (ehCapa(c)) return abrirSerie(c);
      if (c.tipo !== "site" && !noAplicativo() && podeTelaCheia() && !emTelaCheia()) {
        cheiaPeloClique.current = true;
        entrarTelaCheia().then(
          () => deitar(true),
          () => {},
        );
      } else if (emPe()) {
        if (emTelaCheia()) void deitar(true);
        else if (c.tipo !== "site") aviso("Vire o celular para o vídeo ocupar a tela toda");
      }
      abrir(c, true);
    },
    prever: (c) => {
      if (c.tipo === "site" || ehCapa(c)) return abrir(c);
      if (atual?.id === c.id && Motor.estado !== "erro" && Motor.estado !== "parado") return;
      tocar(c);
      if (!emPe() && !ler("dica-clique", false)) {
        /* quem já deu os dois cliques não precisa da dica */
        setTimeout(() => {
          if (document.getElementById("osd")) return;
          gravar("dica-clique", true);
          aviso("Clique duas vezes para abrir em tela cheia");
        }, 700);
      }
    },
    tocarAqui: (c) => {
      if (atual?.id === c.id && Motor.estado !== "erro" && Motor.estado !== "parado")
        Motor.alternar();
      else tocar(c);
    },
    setCheio,
    parar,
    setLista,
    vizinho,
    favoritar: (c) => {
      aviso(alternar(c.id) ? "Adicionado aos favoritos" : "Tirado dos favoritos");
    },
    mudar: (p) => {
      const n = { ...pref, ...p };
      gravar("pref", n);
      const d = document as Document & { startViewTransition?: (f: () => void) => void };
      /* troca de skin com transição suave, se o navegador souber fazer */
      if (p.skin && d.startViewTransition && !atual) d.startViewTransition(() => setPref(n));
      else setPref(n);
    },
    flutuando,
    sobrepor: () => {
      if (!window.FeijoJanela)
        return void Motor.sobrepor().catch(() => aviso("Espere o vídeo começar e tente de novo."));
      /* o Android encolhe o aplicativo inteiro: antes, o vídeo ocupa a tela */
      setCheio(true);
      setTimeout(() => window.FeijoJanela?.sobrepor(), 150);
    },
    miniatura: () => {
      const flutuar = () => {
        tv.mudar({ flutua: true });
        setCheio(false);
      };
      if (window.FeijoJanela) return tv.sobrepor();
      if (atual && (navigator as Navigator & { standalone?: boolean }).standalone)
        return setDialogo({
          titulo: "A miniatura abre pelo Safari",
          texto:
            "O iPhone não permite a janela flutuante em aplicativos abertos pelo ícone da tela de início. No Safari funciona: você continua na sua conta e no mesmo canal.",
          botoes: [["Abrir no Safari", () => levarAoSafari(atual.id)], ["Agora não"]],
        });
      if (!Motor.podeSobrepor()) return flutuar();
      Motor.sobrepor().then(() => {
        if (!ler("dica-miniatura", false)) {
          gravar("dica-miniatura", true);
          aviso("Pode usar outros programas: o canal continua na miniatura");
        }
      }, flutuar);
    },
    transmitir: () => abrirTransmissao(tv),
    dialogo: setDialogo,
    aviso,
    telaCheia: () => {
      if (podeTelaCheia()) return void alternarTelaCheia();
      setDialogo({
        titulo: "Tela cheia no iPhone",
        texto:
          "O Safari do iPhone não deixa um site ocupar a tela toda. Toque em Compartilhar e em “Adicionar à Tela de Início”. Pelo ícone, o player abre em tela cheia.",
        botoes: [["Entendi"]],
      });
    },
  };

  /* ---------- Modo Kids ---------- */
  const trocarKids = (liga: boolean) => {
    if (!gravar("kids", liga)) return aviso("Este aparelho não deixou guardar o Modo Kids.");
    parar();
    setKids(liga);
    setTela("inicio");
    setCats({});
    setFoco(null);
    setTimeout(focarPrimeiro, 60);
    aviso(liga ? "Modo Kids ligado. Para sair, use o PIN." : "Modo Kids desligado.");
  };
  const criarPin = () =>
    setDialogo({
      titulo: "Crie o PIN dos pais",
      texto: "Ele será pedido para sair do Modo Kids. Anote: não há como recuperar.",
      extra: <Pin key="criar" criar ao={() => fechar(() => trocarKids(true))} />,
      botoes: [["Cancelar"]],
    });
  const conferirPin = (titulo: string, ao: () => void) =>
    setDialogo({
      titulo,
      texto: "Digite o PIN dos pais.",
      extra: <Pin key="conferir" ao={() => fechar(ao)} />,
      botoes: [["Cancelar"]],
    });
  const botaoKids = () => {
    if (kids) return conferirPin("Sair do Modo Kids?", () => trocarKids(false));
    if (!db.canais.some((c) => !c.oculto && paraKids(c)))
      return aviso("Ainda não há desenhos nem canais infantis.");
    if (!temPin()) return criarPin();
    setDialogo({
      titulo: "Entrar no Modo Kids?",
      texto: "Só aparecem desenhos e canais infantis. Para sair, use o PIN que você já criou.",
      botoes: [
        ["Entrar", () => trocarKids(true)],
        ["Trocar o PIN", () => conferirPin("Trocar o PIN", criarPin)],
        ["Cancelar"],
      ],
    });
  };

  const sortear = () => {
    const l = visiveis.filter((c) =>
      tela === "series"
        ? !!c.serie || (c.tipo === "tv" && c.cat === "series")
        : c.tipo === (tela === "radio" ? "radio" : tela === "filmes" ? "filme" : "tv") && !c.serie,
    );
    const c = l[Math.floor(Math.random() * l.length)];
    if (c) abrir(c);
  };

  /* ---------- banco: sinal de vida e ordens do painel ---------- */
  const [economia, setEconomia] = useState(false);
  const [impedido, setImpedido] = useState<Motivo | null>(null);
  const cumprir = useRef<(o: Ordem) => void>(() => {});
  cumprir.current = (o) => {
    if (!o.valido) {
      if (fase !== "guia") return;
      parar();
      setDialogo(null);
      setImpedido(o.motivo ?? "bloqueado");
      return setFase("ativar");
    }
    if (fase === "ativar") {
      setImpedido(null);
      setFase("guia");
    }
    setEconomia(!!o.economia);
    if (o.recado)
      setDialogo({ titulo: "Mensagem para você", texto: o.recado, botoes: [["Entendi"]] });
    if ((o.catalogo ?? 0) !== ler("cache.versao", 0))
      void buscarCatalogo()
        .then(() => setDb(Nucleo.db))
        .catch(() => {});
  };
  useEffect(() => {
    if (fase === "abertura") return;
    const sincronizar = (e: StorageEvent) => {
      if (e.key !== (Nucleo.online ? "envira.cache" : "envira.db")) return;
      const salvo = e.newValue
        ? ler<typeof ORIGINAL | null>(Nucleo.online ? "cache" : "db", null)
        : null;
      Nucleo.db = apresentarCanaisMagostream(salvo ?? ORIGINAL, ORIGINAL);
      setDb(Nucleo.db);
    };
    let buscando = false;
    const retomar = async () => {
      if (document.hidden || buscando || (!Nucleo.online && fase === "guia")) return;
      buscando = true;
      try {
        await buscarCatalogo();
        Nucleo.online = true;
        setDb(Nucleo.db);
      } catch {
        // Mantém a última contagem durante uma falha de conexão.
      } finally {
        buscando = false;
      }
    };
    const timer = fase === "ativar" ? setInterval(retomar, 30000) : undefined;
    window.addEventListener("storage", sincronizar);
    document.addEventListener("visibilitychange", retomar);
    window.addEventListener("online", retomar);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sincronizar);
      document.removeEventListener("visibilitychange", retomar);
      window.removeEventListener("online", retomar);
    };
  }, [fase]);
  const ligado = fase === "guia" || !!impedido;
  useEffect(() => (ligado ? ligarPulso((o) => cumprir.current(o)) : undefined), [ligado]);

  /* ---------- partida ---------- */
  const pronto = useRef<Promise<void>>(undefined);
  useEffect(() => {
    if (palco.current) Motor.iniciar(palco.current);
    pronto.current ??= iniciar().then(() => setDb(Nucleo.db));
    {
      const teclas =
        "0 1 2 3 4 5 6 7 8 9 ChannelUp ChannelDown MediaPlayPause MediaPlay MediaPause MediaStop MediaFastForward MediaRewind ColorF2Yellow Guide";
      if (window.tizen?.tvinputdevice)
        for (const k of teclas.split(" "))
          try {
            window.tizen.tvinputdevice.registerKey(k);
          } catch {
            /* controle sem esta tecla */
          }
    }
    const semToque = telaCheiaNoPrimeiroToque();
    const semMovimento = ligarMovimento();
    return () => {
      semToque();
      semMovimento();
      Motor.parar();
    };
  }, []);
  const entrar = useCallback(() => {
    setImpedido(null);
    setFase("guia");
  }, []);
  const depoisDaAbertura = () =>
    void pronto.current?.then(() => {
      setImpedido(Nucleo.impedido);
      setFase(ativado() ? "guia" : "ativar");
    });
  useEffect(() => {
    if (fase !== "guia") return;
    const u = visiveis.find((c) => c.id === ler("ultimo", ""));
    if (pref.inicio === "ultimo" && u && u.tipo !== "site") abrir(u);
    else setTimeout(focarPrimeiro, 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só ao entrar
  }, [fase]);
  useEffect(() => {
    if (fase === "guia") void buscarLicenca();
  }, [fase]);
  /* veio do aplicativo da tela de início: abre o mesmo canal e oferece a miniatura */
  const chegou = useRef(false);
  useEffect(() => {
    if (fase !== "guia" || !Chegada.canal) return;
    const c = visiveis.find((x) => x.id === Chegada.canal);
    if (!chegou.current) {
      chegou.current = true;
      if (c) return tocar(c);
    }
    if (!c || !["tocando", "bloqueado"].includes(motor.estado)) return;
    Chegada.canal = "";
    setDialogo({
      titulo: c.nome,
      texto: "Toque para o canal ficar em uma janela pequena, por cima dos outros aplicativos.",
      botoes: [
        [
          "Assistir em miniatura",
          () => {
            if (Motor.estado === "bloqueado") Motor.alternar();
            tv.miniatura();
          },
        ],
        ["Ficar aqui"],
      ],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só na chegada
  }, [fase, visiveis, motor.estado]);
  /* o Chrome do computador abre a miniatura sozinho ao trocar de aba, se a pessoa permitir */
  useEffect(() => {
    try {
      navigator.mediaSession?.setActionHandler(
        "enterpictureinpicture" as MediaSessionAction,
        () => void Motor.sobrepor().catch(() => {}),
      );
    } catch {
      /* navegador sem esse recurso */
    }
  }, []);
  /* conta uma vez, em cada aparelho, o que entrou na plataforma */
  useEffect(() => {
    if (fase !== "guia") return;
    const visto = ler("novidades", 0);
    const l = novidades(visiveis).filter((c) => c.em! > visto);
    if (!l.length) return;
    gravar("novidades", l[0]!.em);
    aviso(
      l.length === 1 ? "Novo no catálogo • " + l[0]!.nome : l.length + " novos itens em Novidades",
    );
  }, [fase, visiveis, aviso]);
  useEffect(() => {
    Motor.ajuste(pref.ajuste ?? "contain");
    Motor.filtro(pref.filtro ?? "none");
    Motor.qualidade(economia ? "economia" : (pref.qualidade ?? "auto"));
  }, [pref, economia]);

  /* ---------- avisos do motor ---------- */
  Motor.aviso = (e, i) => {
    const c = Motor.atual;
    if (!c) return;
    if (e === "fim") {
      delete pontos.current[c.id];
      gravar("pontos", pontos.current);
      Motor.parar();
      setAtual(null);
      setCheio(false);
    }
    if (e === "externo") {
      parar();
      aviso(c.nome + " não pode ser reproduzido no player.");
    }
    if (e === "erro") {
      /* com a miniatura à vista, ela mesma avisa e oferece o que fazer */
      if (!cheio)
        return document.querySelector("#previa, #flutua-video")
          ? undefined
          : aviso(c.nome + " não respondeu.");
      setDialogo({
        titulo: c.nome,
        texto: i.motivo + (c.geo ? " Este sinal só abre no Brasil." : ""),
        fora: c,
        botoes: [
          ["Próximo canal", () => vizinho(1)],
          ["Tentar de novo", () => tocar(c)],
          ["Ir ao guia", () => setCheio(false)],
        ],
      });
    }
  };

  /* ---------- o vídeo atrás do guia ---------- */
  /* #fundo é uma parede com um buraco no lugar da prévia: assim funciona também com o vídeo nativo das TVs. */
  const ultima = useRef("");
  const encaixar = useCallback(() => {
    const f = fundo.current;
    const pa = palco.current;
    if (!f || !pa) return;
    const p = cheio ? null : document.getElementById(flutuando ? "flutua-video" : "previa");
    let r: Area | null = null;
    if (!cheio) {
      const b = p?.getBoundingClientRect();
      r = b?.width ? { x: b.left, y: b.top, w: b.width, h: b.height } : ESCONDIDO;
    }
    const chave = JSON.stringify([r, flutuando]);
    if (chave === ultima.current) return;
    ultima.current = chave;
    f.style.display = r ? "block" : "none";
    /* flutuando, o vídeo passa por cima do guia e a parede não precisa de buraco */
    const b = r && flutuando ? ESCONDIDO : r;
    if (b)
      f.style.cssText = `display:block;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
    Motor.area(r);
  }, [cheio, flutuando]);
  useLayoutEffect(encaixar);
  useEffect(() => {
    window.addEventListener("resize", encaixar);
    document.addEventListener("animationend", encaixar);
    document.addEventListener("transitionend", encaixar);
    document.addEventListener("previa-mudou", encaixar);
    const t = setInterval(encaixar, 700);
    return () => {
      window.removeEventListener("resize", encaixar);
      document.removeEventListener("animationend", encaixar);
      document.removeEventListener("transitionend", encaixar);
      document.removeEventListener("previa-mudou", encaixar);
      clearInterval(t);
    };
  }, [encaixar]);

  /* ---------- diálogo ---------- */
  const antes = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!dialogo) return;
    antes.current = document.activeElement as HTMLElement | null;
    focar(document.querySelector<HTMLElement>("#dialogo .f"));
  }, [dialogo]);
  const fechar = (ao?: () => void) => {
    setDialogo(null);
    const a = antes.current;
    setTimeout(() => a?.isConnected && camada().contains(a) && focar(a), 0);
    ao?.();
  };

  const deslogar = () =>
    setDialogo({
      titulo: "Sair da sua conta?",
      texto:
        "Este aparelho volta para a tela do PIN. Para entrar de novo, é só digitar o seu PIN. Os favoritos sincronizados ficam na sua conta.",
      botoes: [
        [
          "Sair",
          () => {
            parar();
            sairDaConta();
            setTela("inicio");
            setFase("ativar");
          },
        ],
        ["Ficar"],
      ],
    });

  const conta = () => {
    const l = licenca();
    const p = l && prazo(l);
    const ir = (t: Tela) => () => {
      setRumo("vai");
      setTela(t);
      setFoco(null);
      setTimeout(focarPrimeiro, 60);
    };
    setDialogo({
      titulo: quemUsa() || "Minha conta",
      texto: l
        ? resumoDaConta(l) +
          (p ? `. ${p.texto === "Venceu" ? "Venceu" : "Vence"} em ${p.data}.` : "")
        : "",
      menu: true,
      botoes: [
        /* a barra de cima fica só com o essencial: o resto mora aqui */
        ...(atual && atual.tipo !== "radio" && !ehTv()
          ? ([
              [motor.naTv ? "Transmissão na TV" : "Transmitir para a TV", tv.transmitir, Cast],
            ] as Dialogo["botoes"])
          : []),
        ...(atual && atual.tipo !== "radio" && !motor.naTv && Motor.web()
          ? ([
              ["Assistir em miniatura", () => tv.miniatura(), PictureInPicture2],
            ] as Dialogo["botoes"])
          : []),
        ["Sortear um canal", sortear, Shuffle],
        ["Modo Kids", botaoKids, Baby],
        ...(emPe() && !noAplicativo()
          ? ([["Tela cheia", () => tv.telaCheia(), Maximize]] as Dialogo["botoes"])
          : []),
        ["Aparência", ir("aparencia"), Palette],
        ["Sobre", ir("sobre"), InfoIcone],
        ...(noAplicativo()
          ? []
          : ([
              ["Painel do administrador", () => location.assign("/painel"), ShieldCheck],
            ] as Dialogo["botoes"])),
        ["Sair da conta", deslogar, LogOut],
      ],
    });
  };

  /* ---------- controle remoto e teclado ---------- */
  const sair = () => {
    if (!window.EnviraNativo && !window.tizen) return false;
    setDialogo({
      titulo: `Sair do ${cfg.nome}?`,
      texto: "Você pode voltar quando quiser. O aplicativo continua ativado.",
      botoes: [
        [
          "Sair",
          () => {
            Motor.parar();
            if (window.EnviraNativo) window.EnviraNativo.sair();
            else window.tizen.application.getCurrentApplication().exit();
          },
        ],
        ["Ficar"],
      ],
    });
    return true;
  };
  const voltar = () => {
    if (dialogo) {
      fechar(motor.estado === "erro" ? dialogo.botoes.at(-1)?.[1] : undefined);
      return true;
    }
    if (lista) {
      setLista(false);
      if (!cheio) setTimeout(focarPrimeiro, 30);
      return true;
    }
    const pin = document.querySelector<HTMLElement>(".folha .fechar");
    if (pin) {
      pin.click();
      return true;
    }
    if (fase !== "guia") return sair();
    if (cheio) {
      if (Controles.visiveis && motor.estado === "tocando") Controles.esconder();
      else setCheio(false);
      return true;
    }
    if (tela === "series" && serieAberta(cats["series"])) {
      setCats((x) => ({ ...x, series: "" }));
      setTimeout(focarPrimeiro, 30);
      return true;
    }
    if (tela !== "inicio") {
      setTela("inicio");
      setTimeout(focarPrimeiro, 30);
      return true;
    }
    return sair();
  };
  const digitar = (n: string) => {
    const d = (digitos + n).slice(-4);
    setDigitos(d);
    clearTimeout(relogios.current.dig);
    relogios.current.dig = setTimeout(() => {
      setDigitos("");
      const c = +d ? visiveis.find((x) => x.numero === +d) : undefined;
      if (c) acoes.current.abrir(c);
      else aviso("Não existe canal " + +d);
    }, 1400);
  };
  const tecla = (e: KeyboardEvent) => {
    const k = e.keyCode;
    const a = document.activeElement as HTMLInputElement | null;
    const escreve = a?.tagName === "INPUT" && a.type !== "range";
    if (fase === "abertura" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 10009 || k === 461 || k === 27 || (k === 8 && !escreve && fase === "guia")) {
      if (voltar()) e.preventDefault();
      return;
    }
    const dir = ({ 37: "left", 38: "up", 39: "right", 40: "down" } as Record<number, Direcao>)[k];
    const noVideo = cheio && !dialogo && !lista;
    if (dir) {
      const h = dir === "left" || dir === "right";
      if (escreve && h) return;
      e.preventDefault();
      if (noVideo) {
        if (!Controles.visiveis) {
          if (dir === "up") vizinho(1);
          else if (dir === "down") vizinho(-1);
          else {
            Controles.mostrar();
            if (atual?.tipo === "filme") {
              Motor.buscar(dir === "right" ? 15 : -15);
              focar(document.getElementById("prog"));
            }
          }
          return;
        }
        Controles.mostrar();
        if (h && a?.id === "prog") return Motor.buscar(dir === "right" ? 15 : -15);
      }
      return mover(dir);
    }
    if (fase !== "guia") return;
    if (k === 13 && noVideo && !Controles.visiveis) {
      e.preventDefault();
      return Controles.mostrar();
    }
    if (k === 32 && noVideo) {
      e.preventDefault();
      return Motor.alternar();
    }
    if (escreve) return;
    if (/^\d$/.test(e.key) || (k >= 48 && k <= 57))
      return digitar(/^\d$/.test(e.key) ? e.key : String(k - 48));
    if (k === 70) return tv.telaCheia();
    if (k === 76 || k === 458) return setLista(!lista); // L no teclado, Guia no controle Samsung
    if (k === 77 && Motor.web()) return Motor.volume(motor.volume || 1, !motor.mudo);
    if (k === 405) {
      /* amarela: o cartão em foco na lista, ou o canal que está tocando */
      const id = cheio ? "" : a?.dataset["canal"];
      const c = [...visiveis, ...capasDe(visiveis)].find((x) => x.id === id) ?? atual;
      return c && tv.favoritar(c);
    }
    if (!atual) return;
    if ([10252, 179, 415, 19].includes(k)) Motor.alternar();
    else if (k === 413 || k === 178) parar();
    else if ([427, 33, 10233].includes(k)) vizinho(1);
    else if ([428, 34, 10232].includes(k)) vizinho(-1);
    else if ((k === 417 || k === 412) && cheio) Motor.buscar(k === 417 ? 30 : -30);
    else return;
    e.preventDefault();
  };
  const acoes = useRef({ tecla, voltar, abrir, guardarPonto, setCheio });
  acoes.current = { tecla, voltar, abrir, guardarPonto, setCheio };
  useEffect(() => {
    const t = (e: KeyboardEvent) => acoes.current.tecla(e);
    const v = () => {
      if (document.hidden) {
        acoes.current.guardarPonto();
        Motor.suspender();
      } else Motor.restaurar();
    };
    window.voltar = () => acoes.current.voltar(); // botão Voltar do app Android
    window.naJanela = (ligada) => {
      document.documentElement.classList.toggle("na-janela", ligada);
      if (!ligada) acoes.current.setCheio(false);
    };
    /* deitar o telefone abre o vídeo na tela inteira; levantar volta ao guia */
    const pe = ehCelular() ? matchMedia("(orientation: portrait)") : null;
    const virou = () => {
      const c = Motor.atual;
      /* o teclado aberto também deixa a janela mais larga do que alta */
      if (!c || c.tipo === "radio" || document.activeElement?.tagName === "INPUT") return;
      acoes.current.setCheio(!pe!.matches);
    };
    pe?.addEventListener("change", virou);
    document.addEventListener("keydown", t);
    document.addEventListener("visibilitychange", v);
    return () => {
      pe?.removeEventListener("change", virou);
      document.removeEventListener("keydown", t);
      document.removeEventListener("visibilitychange", v);
    };
  }, []);

  const Parte = PARTES[tela];
  const toca = motor.estado === "tocando" || motor.estado === "carregando";
  return (
    <Contexto.Provider value={tv}>
      <div
        id="tv"
        data-skin={skin.id}
        data-formato={formato}
        className={(cheio ? "cheio" : flutuando ? "solto" : "") + (calmo ? " calmo" : "")}
        style={{ "--letra": pref.letra ?? 1 } as CSSProperties}
      >
        <div id="palco" ref={palco}>
          {atual?.tipo === "radio" && <Ondas />}
        </div>
        <div id="fundo" ref={fundo} />
        {fase === "guia" && (
          <div id="app" className={atual && !flutuando ? "com-mini" : ""}>
            <header className="topo">
              <Marca
                nome={cfg.nome}
                dev={cfg.dev}
                ao={() => {
                  setRumo("volta");
                  setTela("inicio");
                  setFoco(null);
                }}
              />
              <Filtros
                rotulo="Telas"
                classe="abas"
                itens={kids ? TELAS.filter((t) => TELAS_KIDS.includes(t.id)) : TELAS}
                sel={tela}
                ao={(t) => {
                  setRumo(ordem(t) > ordem(tela) ? "vai" : "volta");
                  setTela(t);
                  setFoco(null);
                }}
              />
              {atual && !flutuando && (
                <div className="mini" data-trava="1">
                  <Tocando parado={motor.estado !== "tocando"} />
                  <b>
                    {motor.naTv ? "Na TV · " : ""}
                    {atual.nome}
                  </b>
                  <button
                    type="button"
                    className="icone f"
                    aria-label={toca ? "Pausar" : "Continuar"}
                    onClick={Motor.alternar}
                  >
                    {toca ? <Pause /> : <Play />}
                  </button>
                  <BotaoTransmitir />
                  {Motor.web() && !motor.naTv && (
                    <button
                      type="button"
                      className="icone f"
                      aria-label="Miniatura"
                      title="Assistir em miniatura"
                      onClick={tv.miniatura}
                    >
                      <PictureInPicture2 />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icone f"
                    aria-label="Ampliar"
                    onClick={() => setCheio(true)}
                  >
                    <Expand />
                  </button>
                  <button
                    type="button"
                    className="icone f"
                    aria-label="Parar"
                    title="Parar"
                    onClick={parar}
                  >
                    <Square />
                  </button>
                </div>
              )}
              <button
                type="button"
                className="icone f plano abrir-guia"
                aria-label="Lista de canais"
                title="Guia de canais (L)"
                aria-keyshortcuts="L"
                onClick={() => setLista(true)}
              >
                <PanelsTopLeft />
                <span className="texto-guia">Guia</span>
              </button>
              {kids && (
                <button
                  type="button"
                  className="icone f plano kids ligado"
                  aria-label="Sair do Modo Kids"
                  title="Sair do Modo Kids"
                  onClick={botaoKids}
                >
                  <LockOpen />
                </button>
              )}
              <BotaoTelaCheia />
              {!kids && <Conta ao={conta} />}
              <Relogio />
            </header>
            <main className={atual ? "" : rumo} key={tela + (tela === "inicio" ? formato : "")}>
              <Parte />
            </main>
          </div>
        )}
        {cheio && atual && <Reprodutor />}
        {flutuando && !cheio && fase === "guia" && <Flutuante encaixar={encaixar} parar={parar} />}
        {lista && fase === "guia" && <ListaCanais fechar={() => acoes.current.voltar()} />}
        {fase === "ativar" && <Ativacao cfg={cfg} impedido={impedido} ao={entrar} />}
        {fase === "abertura" && <Abertura cfg={cfg} ao={depoisDaAbertura} />}
        {dialogo && (
          <div
            id="dialogo"
            className={
              dialogo.lado ? "de-lado" : dialogo.menu ? "menu" : dialogo.fora ? "fora" : ""
            }
            onClick={(e) => e.target === e.currentTarget && acoes.current.voltar()}
          >
            <div className="caixa" role="dialog" aria-modal="true" aria-labelledby="dlg-t">
              {dialogo.fora && (
                <span className="placa" style={pintar(dialogo.fora)} aria-hidden="true">
                  <Figura c={dialogo.fora} />
                </span>
              )}
              <h2 id="dlg-t">{dialogo.titulo}</h2>
              {dialogo.fora && <strong>Fora do ar</strong>}
              {dialogo.texto && <p>{dialogo.texto}</p>}
              {dialogo.extra}
              <div className="botoes" data-trava="1">
                {dialogo.botoes.map(([t, ao, Icone], i) => (
                  <button
                    type="button"
                    key={t}
                    className={"bt f" + (i ? "" : " pri")}
                    onClick={() => fechar(ao)}
                  >
                    {Icone && <Icone aria-hidden="true" />}
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {digitos && <div id="digito">{digitos}</div>}
        <div id="aviso" className={recado ? "on" : ""} role="status">
          {recado}
        </div>
      </div>
    </Contexto.Provider>
  );
}

/** De quem é o PIN usado neste aparelho; abre os atalhos da conta. */
function Conta({ ao }: { ao: () => void }) {
  const [nome] = useState(() => quemUsa() || "Minha conta");
  const [l, setL] = useState(licenca);
  useEffect(() => {
    const ver = () => setL(licenca());
    void buscarLicenca().then(ver);
    /* o pulso já traz o vencimento: aqui é só reler */
    const t = setInterval(ver, 30_000);
    return () => clearInterval(t);
  }, []);
  const p = l && prazo(l);
  return (
    <button
      type="button"
      className={"conta f" + (p?.acabando ? " acabando" : "")}
      aria-haspopup="dialog"
      aria-label={`Conta: ${nome}${l && p ? `. ${resumoDaConta(l)}` : ""}`}
      title={p ? `${nome}: vence em ${p.data}` : nome}
      onClick={ao}
    >
      <span className="inicial">{nome[0]}</span>
      <span className="quem">
        <b>{nome}</b>
        {l && p && <small>{resumoDaConta(l).replace(/^.*?, /, "")}</small>}
      </span>
      {p && (
        <i className="dias" aria-hidden="true">
          {p.curto}
        </i>
      )}
      <ChevronDown />
    </button>
  );
}

/** As cores da animação vêm da skin em uso. */
function Ondas() {
  const { anima, skin } = useTv();
  const [cores, setCores] = useState(["#08090e", "#3a1c3d", "#f6b94a", "#ee9cc6"]);
  useLayoutEffect(() => {
    const s = getComputedStyle(document.getElementById("tv")!);
    setCores(["--v0", "--v1", "--v2", "--v3"].map((k) => s.getPropertyValue(k).trim()));
  }, [skin.id]);
  return <Animacao estilo={anima} cores={cores} />;
}
