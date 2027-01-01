/* Painel do administrador. Com o banco, tudo vale para todos os aparelhos; sem ele, só para este. */
import {
  ArrowLeft,
  Clapperboard,
  Eye,
  EyeOff,
  History,
  KeyRound,
  LayoutDashboard,
  ListMusic,
  LoaderCircle,
  LogOut,
  MonitorSmartphone,
  Pencil,
  Play,
  Plus,
  Shapes,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Undo2,
  X,
  Tv,
  Zap,
  Mail,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { contar, datarNovos, ehNovo, semAcento } from "../contexto";
import { escreverM3U, lerM3U } from "../m3u";
import { aplicarAtualizacaoCanais } from "../atualizacao-canais";
import { removidosDoPacote, apresentarCanaisMagostream } from "../busca-canais";
import { admin, entrar as entrarNoBanco, ErroBanco, sair as sairDoBanco, sessao } from "../banco";
import { buscarCatalogo, codigoLocal, gravar, iniciar, ler, Nucleo, ORIGINAL } from "../nucleo";
import { ligarOffline } from "../offline";
import { Marca } from "../pecas";
import { AcoesPrevia, PreviaCanal, TelaCheiaPainel } from "./PreviaCanal";
import { Aparelhos } from "./Aparelhos";
import { Contas } from "./Contas";
import { Geral } from "./Geral";
import { Historico } from "./Historico";
import { Importado } from "./Importado";
import { Seguranca } from "./Seguranca";
import { MarcaKids, marcarKids } from "./Kids";
import { Titulos } from "./Titulos";
import { Campo, idLivre, plural, slug, Tabela, type Janela, type Mesa, type Vivo } from "./vivo";
import { PUBLICO } from "../sitio";
import { foto, SKINS } from "../skins";
import type { Canal, Catalogo, Config, Tipo } from "../tipos";
import "./painel.css";

interface Saude {
  ok: boolean | null;
  motivo?: string;
  altura?: number;
}
type Pag =
  | "geral"
  | "aparelhos"
  | "contas"
  | "historico"
  | "canais"
  | "titulos"
  | "categorias"
  | "listas"
  | "player"
  | "seguranca";
const PAGS: [Pag, string, LucideIcon][] = [
  ["geral", "Visão geral", LayoutDashboard],
  ["aparelhos", "Aparelhos", MonitorSmartphone],
  ["contas", "Contas e códigos", KeyRound],
  ["historico", "Histórico", History],
  ["canais", "Canais", Tv],
  ["titulos", "Filmes e séries", Clapperboard],
  ["categorias", "Categorias", Shapes],
  ["listas", "Listas M3U", ListMusic],
  ["player", "Player", SlidersHorizontal],
  ["seguranca", "Segurança", ShieldCheck],
];
const TIPOS: Record<Tipo, string> = {
  tv: "TV ao vivo",
  radio: "Rádio",
  filme: "Filme ou vídeo",
  youtube: "YouTube oficial",
  site: "Atalho para site",
};
const soCatalogo = (d: Catalogo): Catalogo => ({
  versao: 1,
  config: d.config,
  categorias: d.categorias,
  canais: d.canais,
  removidos: removidosDoPacote(d.canais, ORIGINAL),
});
const maiorNumero = (l: Canal[]) => l.reduce((n, c) => Math.max(n, c.numero || 0), 0);
function baixar(nome: string, texto: string, tipo: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
/* ---------- entrada ---------- */
function Entrada({ cfg, ao }: { cfg: Config; ao: () => Promise<void> }) {
  const online = Nucleo.online;
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setIndo(true);
    try {
      if (online) await entrarNoBanco(email.trim().toLowerCase(), senha);
      else if (!codigoLocal(senha)?.dono)
        throw new Error("Esse não é o código do dono. Confira os 6 números.");
      await ao();
    } catch (x) {
      setErro((x as Error).message);
      setIndo(false);
    }
  }
  const n = (t: Tipo[]) => Nucleo.db.canais.filter((c) => t.includes(c.tipo)).length;
  const barras: [string, number][] = [
    ["Canais de TV", n(["tv", "youtube", "site"])],
    ["Rádios", n(["radio"])],
    ["Filmes e desenhos", n(["filme"])],
  ];
  const maior = Math.max(...barras.map((b) => b[1]), 1);
  return (
    <div className="entrada">
      <section className="capa-entrada" style={{ backgroundImage: `url(${foto("envira")})` }}>
        <Marca nome={cfg.nome} href="/" />
        <div>
          <h1>Bem-vindo, administrador.</h1>
          <p>Seu painel está a um passo.</p>
          {barras.map(([t, q], i) => (
            <div className="medida" key={t} style={{ animationDelay: `${0.15 + i * 0.1}s` }}>
              <span>
                {t} <b>{q}</b>
              </span>
              <i style={{ width: `${(q / maior) * 100}%`, animationDelay: `${0.4 + i * 0.12}s` }} />
            </div>
          ))}
          <p className="fraco">Desenvolvido por {cfg.dev}</p>
        </div>
      </section>
      <form className="acesso" onSubmit={entrar}>
        <span className="cadeado">
          <ShieldCheck />
        </span>
        <h2>Painel do administrador</h2>
        <p>
          {online
            ? `Contas, aparelhos e canais do ${cfg.nome}.`
            : "O banco de dados não respondeu. Com o código do dono, você ajusta os canais só neste aparelho."}
        </p>
        {online && (
          <>
            <label htmlFor="email">E-mail</label>
            <div className="senha">
              <Mail aria-hidden="true" />
              <input
                id="email"
                type="email"
                autoFocus
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </>
        )}
        <label htmlFor="cod">{online ? "Senha" : "Código do dono"}</label>
        <div className="senha">
          <KeyRound aria-hidden="true" />
          <input
            id="cod"
            autoFocus={!online}
            type={ver ? "text" : "password"}
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          <button
            type="button"
            className="ic"
            aria-label={ver ? "Esconder" : "Mostrar"}
            onClick={() => setVer(!ver)}
          >
            {ver ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <p className="erro" role="alert">
          {erro}
        </p>
        <button className="b pri" disabled={indo}>
          {indo && <LoaderCircle className="roda" />} Entrar no painel
        </button>
        <a className="b" href="/">
          <ArrowLeft /> Voltar ao player
        </a>
      </form>
    </div>
  );
}

/* ---------- janela ---------- */
function Dialogo({ j, fechar, erro }: { erro: string; j: Janela; fechar: () => void }) {
  const [salvando, setSalvando] = useState(false);
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => r.current?.showModal(), []);
  return (
    <dialog
      ref={r}
      className="janela"
      aria-labelledby="titulo-janela"
      onCancel={(e) => {
        if (salvando) e.preventDefault();
      }}
      onClose={fechar}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (salvando) return;
          setSalvando(true);
          try {
            if ((await j.ao(new FormData(e.currentTarget))) !== false) r.current?.close();
          } finally {
            setSalvando(false);
          }
        }}
      >
        <h2 id="titulo-janela">{j.titulo}</h2>
        {j.corpo}
        {erro && (
          <p className="erro-gravacao" role="alert">
            {erro}
          </p>
        )}
        <footer>
          {!j.so && (
            <button
              type="button"
              autoFocus={j.perigo}
              disabled={salvando}
              className="b"
              onClick={() => r.current?.close()}
            >
              Cancelar
            </button>
          )}
          <button disabled={salvando} className={"b " + (j.perigo ? "per" : "pri")}>
            {salvando ? "Aguarde…" : j.ok}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
const Bloco = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="bloco">
    <h2>{titulo}</h2>
    {children}
  </section>
);
export default function Painel() {
  const [pronto, setPronto] = useState(false);
  const [db, setDb] = useState<Catalogo | null>(null);
  const [pag, setPag] = useState<Pag>("geral");
  const [previa, setPrevia] = useState<{ id: string; grande: boolean } | null>(null);
  const ativo = db?.canais.find((c) => c.id === previa?.id && c.tipo !== "site");
  const reproduzir = (c: Canal, grande: boolean) => setPrevia({ id: c.id, grande });
  const fecharPrevia = useCallback(() => setPrevia(null), []);
  const ampliar = useCallback((grande: boolean) => {
    setPrevia((p) => (p && p.grande !== grande ? { ...p, grande } : p));
  }, []);
  useEffect(() => {
    if (!ativo) fecharPrevia();
  }, [ativo, fecharPrevia]);
  const [nota, setNota] = useState<{ t: string; mal: boolean } | null>(null);
  const [janela, setJanela] = useState<Janela | null>(null);
  const [saude, setSaude] = useState<Record<string, Saude>>({});
  const [teste, setTeste] = useState<[number, number] | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [situacao, setSituacao] = useState("");
  const [ordem, setOrdem] = useState<"novos" | "numero">("novos");
  const [limite, setLimite] = useState(80);
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());
  const [apagados, setApagados] = useState<Canal[]>([]);
  const [m3u, setM3u] = useState("");
  const [m3uUrl, setM3uUrl] = useState("");
  const [vivo, setVivo] = useState<Vivo | null>(null);
  const [atrasado, setAtrasado] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const online = Nucleo.online;
  const gravando = useRef(false);
  const versaoAberta = useRef(0);

  const avisar = useCallback((t: string, mal = false) => {
    setNota({ t, mal });
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => setNota(null), mal ? 6000 : 3000);
  }, []);
  /** Sessão vencida leva de volta à entrada; outros erros sobem para quem pediu. */
  const banco = useCallback(async <T,>(nome: string, corpo?: Record<string, unknown>) => {
    try {
      return await admin<T>(nome, corpo);
    } catch (e) {
      const { status } = e as ErroBanco;
      if (status === 401 || status === 403) {
        sairDoBanco();
        setDb(null);
        setVivo(null);
      }
      throw e;
    }
  }, []);
  const atualizar = useCallback(async () => {
    const v = await banco<Vivo>("tv_painel");
    const nomes = new Map(v.codigos.map((c) => [c.codigo, c.nome]));
    for (const a of v.aparelhos) a.conta = nomes.get(a.codigo) ?? "";
    setVivo(v);
    setAtrasado(false);
  }, [banco]);
  const abrir = useCallback(async () => {
    if (Nucleo.online) {
      await atualizar();
      await buscarCatalogo();
      versaoAberta.current = ler("cache.versao", 0);
    }
    setDb(
      structuredClone(
        Nucleo.online
          ? Nucleo.db
          : apresentarCanaisMagostream(ler<Catalogo | null>("db", null) ?? ORIGINAL, ORIGINAL),
      ),
    );
  }, [atualizar]);
  useEffect(ligarOffline, []);
  useEffect(() => {
    void iniciar().then(async () => {
      if (Nucleo.online && sessao()) await abrir().catch(() => {});
      setPronto(true);
    });
  }, [abrir]);
  /* tempo real: busca de novo a cada 5 segundos, só com o painel à vista */
  const dentro = !!vivo;
  useEffect(() => {
    if (!dentro) return;
    let indo = false;
    const i = setInterval(() => {
      if (indo || document.hidden) return;
      indo = true;
      void atualizar()
        .catch(() => setAtrasado(true))
        .finally(() => (indo = false));
    }, 5000);
    return () => clearInterval(i);
  }, [dentro, atualizar]);

  /** Aplica a mudança numa cópia e só troca se for salva. */
  async function mudar(f: (d: Catalogo) => void, ok = "Salvo.") {
    if (gravando.current) return false;
    gravando.current = true;
    try {
      const novo = structuredClone(db!);
      f(novo);
      datarNovos(db!.canais, novo.canais);
      novo.removidos = removidosDoPacote(novo.canais, ORIGINAL);
      if (online) {
        const atual = await banco<{ versao: number }>("tv_catalogo", {
          p_versao: versaoAberta.current,
        });
        if (atual.versao !== versaoAberta.current) {
          throw new Error(
            "O catálogo mudou em outro aparelho. Recarregue o painel antes de salvar.",
          );
        }
        const v = await banco<number>("tv_catalogo_salvar", { p_dados: soCatalogo(novo) });
        versaoAberta.current = v;
        gravar("cache", soCatalogo(novo));
        gravar("cache.versao", v);
      } else if (!gravar("db", soCatalogo(novo)))
        throw new Error("Este navegador não deixou salvar. A memória pode estar cheia.");
      Nucleo.db = novo;
      setDb(novo);
      avisar(ok);
      return true;
    } catch (e) {
      avisar((e as Error).message, true);
      return false;
    } finally {
      gravando.current = false;
    }
  }
  const acao: Mesa["acao"] = async (nome, corpo, ok) => {
    try {
      const r = await banco<never>(nome, corpo);
      avisar(typeof ok === "string" ? ok : ok(r));
      void atualizar().catch(() => {});
      return r;
    } catch (e) {
      /* função que o banco ainda não tem */
      const falta = (e as ErroBanco).status === 404;
      avisar(falta ? "Falta rodar o SQL novo no Supabase." : (e as Error).message, true);
      return undefined;
    }
  };
  const sair = () => {
    fecharPrevia();
    if (online) sairDoBanco();
    setVivo(null);
    setDb(null);
  };
  const confirmar = (titulo: string, texto: string, ok: string, ao: () => unknown) =>
    setJanela({ titulo, ok, perigo: true, corpo: <p>{texto}</p>, ao: () => ao() });

  const filtrados = useMemo(() => {
    const t = semAcento(q.trim());
    const noNome = (c: Canal) => !!t && semAcento(c.nome).includes(t);
    const vez = new Map((db?.canais ?? []).map((c, i) => [c.id, i]));
    return (db?.canais ?? [])
      .filter(
        (c) =>
          (!cat || c.cat === cat) &&
          (!t || semAcento(`${c.nome} ${c.regiao} ${c.url}`).includes(t)) &&
          (!situacao ||
            (situacao === "oculto"
              ? c.oculto
              : situacao === "novo"
                ? ehNovo(c)
                : saude[c.id]?.ok === false)),
      )
      .sort(
        (a, b) =>
          // Quem tem o termo no nome vem antes de quem só tem no link.
          +noNome(b) - +noNome(a) ||
          (ordem === "novos" ? vez.get(b.id)! - vez.get(a.id)! : a.numero - b.numero),
      );
  }, [db, q, cat, situacao, saude, ordem]);

  if (!pronto) return <div id="painel" />;
  if (!db)
    return (
      <div id="painel">
        <Entrada cfg={Nucleo.db.config} ao={abrir} />
      </div>
    );

  /* a marca continua valendo quando a busca muda: dá para juntar canais de várias buscas */
  const escolhidos = db.canais.filter((c) => marcados.has(c.id));
  const novos = db.canais.filter(ehNovo).length;
  const todosMarcados = filtrados.length > 0 && filtrados.every((c) => marcados.has(c.id));
  const marcar = (l: Canal[], liga: boolean) =>
    setMarcados((m) => {
      const s = new Set(m);
      for (const c of l)
        if (liga) s.add(c.id);
        else s.delete(c.id);
      return s;
    });
  const removerMarcados = () =>
    setJanela({
      titulo: `Remover ${plural(escolhidos.length, "canal", "canais")}?`,
      ok: "Remover da plataforma",
      perigo: true,
      corpo: (
        <>
          <p>Eles saem do site, do PC e do Android para todos os usuários.</p>
          <ul className="nomes">
            {escolhidos.map((c) => (
              <li key={c.id}>{c.nome}</li>
            ))}
          </ul>
        </>
      ),
      ao: async () => {
        const ids = new Set(escolhidos.map((c) => c.id));
        const salvo = await mudar(
          (d) => {
            d.canais = d.canais.filter((c) => !ids.has(c.id));
          },
          plural(ids.size, "canal removido.", "canais removidos."),
        );
        if (!salvo) return false;
        setApagados(escolhidos);
        setMarcados(new Set());
        return true;
      },
    });

  const conta = (t: Tipo) => db.canais.filter((c) => c.tipo === t).length;
  const testaveis = db.canais.filter(
    (c) => c.tipo === "tv" || c.tipo === "radio" || c.tipo === "filme",
  );
  const testados = Object.values(saude);
  const falhas = testados.filter((s) => s.ok === false).length;

  async function testar(c: Canal): Promise<Saude> {
    const fim = new AbortController();
    const prazo = () => AbortSignal.any([fim.signal, AbortSignal.timeout(12000)]);
    const pedir = (u: string | URL, mode: RequestMode = "cors") =>
      fetch(u, { mode, signal: prazo() });
    // Num site https o navegador nem tenta abrir endereço http.
    if (location.protocol === "https:" && c.url.startsWith("http:"))
      return { ok: null, motivo: "HTTP • testar no aplicativo" };
    try {
      let r = await pedir(c.url);
      // Segue da lista até um pedaço do vídeo: há canal com lista no ar e vídeo bloqueado.
      for (let i = 0; i < 3 && r.ok && /m3u8/i.test(r.url); i++) {
        const linhas = (await r.text()).split(/\r?\n/).filter((x) => x.trim() && x[0] !== "#");
        if (!linhas.length) return { ok: false, motivo: "lista vazia" };
        r = await pedir(new URL(linhas.at(-1)!.trim(), r.url));
      }
      if (!r.ok) return { ok: false, motivo: "HTTP " + r.status };
      if (/text\/html|application\/json/i.test(r.headers.get("content-type") ?? ""))
        return { ok: false, motivo: "resposta sem mídia" };
      const trecho = await r.body?.getReader().read();
      return trecho?.value?.length
        ? { ok: true }
        : { ok: null, motivo: "Sem dados para verificar" };
    } catch {
      // O servidor existe, mas não deixa sites lerem a resposta: não dá para dizer que falhou.
      return await pedir(c.url, "no-cors").then(
        () => ({ ok: null, motivo: "Não deu para conferir" }),
        () => ({ ok: false, motivo: "o servidor não respondeu" }),
      );
    } finally {
      // Rádio e vídeo ao vivo nunca acabam: sem isto continuariam baixando.
      fim.abort();
    }
  }
  async function testarTodos() {
    const fila = [...testaveis];
    let feitos = 0;
    let lote: Record<string, Saude> = {};
    let semFonte: Saude | null = null;
    const repetidos = new Set<string>();
    setTeste([0, fila.length]);
    // Uma atualização por segundo: redesenhar a lista a cada canal travava o teste.
    const mostrar = () => {
      const novos = lote;
      lote = {};
      setSaude((s) => ({ ...s, ...novos }));
      setTeste([feitos, testaveis.length]);
    };
    const relogio = setInterval(mostrar, 1000);
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        for (let c = fila.shift(); c; c = fila.shift()) {
          const repassado = c.url.startsWith("/api/sinal/");
          const r: Saude = (repassado && semFonte) || (await testar(c));
          // 503 no repasse é falta de configuração no site: vale para todos os canais dele.
          if (repassado && r.motivo === "HTTP 503") semFonte = r;
          // Uma falha pode ser passageira: só vale depois da segunda.
          else if (r.ok === false && !repetidos.has(c.id)) {
            repetidos.add(c.id);
            fila.push(c);
            continue;
          }
          lote[c.id] = r;
          feitos++;
        }
      }),
    );
    clearInterval(relogio);
    mostrar();
    setTeste(null);
    setQ("");
    setCat("");
    setSituacao("mal");
    avisar("Teste terminado. Aqui estão os que falharam.");
  }
  function editar(c?: Canal) {
    const n: Partial<Canal> = c ?? {
      tipo: "tv",
      cat: cat || db!.categorias[0]?.id || "",
      regiao: "AC",
      numero: maiorNumero(db!.canais) + 1,
    };
    setJanela({
      titulo: c ? "Editar canal" : "Adicionar canal",
      ok: c ? "Salvar canal" : "Adicionar canal",
      corpo: (
        <div className="campos">
          <Campo nome="nome" rotulo="Nome" defaultValue={n.nome} required autoFocus />
          <Campo
            nome="url"
            rotulo="Link (m3u8, mp3, mp4, YouTube ou site)"
            type="url"
            defaultValue={n.url}
            required
          />
          <div className="duas">
            <label>
              Tipo
              <select name="tipo" defaultValue={n.tipo}>
                {Object.entries(TIPOS).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Categoria
              <select name="cat" defaultValue={n.cat}>
                {db!.categorias.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                  </option>
                ))}
              </select>
            </label>
            <Campo
              nome="numero"
              rotulo="Número no controle"
              type="number"
              min={0}
              max={9999}
              defaultValue={n.numero}
            />
            <Campo nome="regiao" rotulo="Estado ou país" defaultValue={n.regiao} />
          </div>
          <Campo nome="logo" rotulo="Link do logotipo (opcional)" defaultValue={n.logo} />
          <Campo nome="desc" rotulo="Descrição (opcional)" defaultValue={n.desc} />
          <label className="marcar">
            <input type="checkbox" name="geo" defaultChecked={!!n.geo} /> Só abre no Brasil
          </label>
          <MarcaKids c={n} />
        </div>
      ),
      ao: (f) => {
        const v = (k: string) => String(f.get(k) ?? "").trim();
        const numero = +v("numero") || 0;
        const rep = db!.canais.find((x) => x.numero === numero && x.id !== c?.id);
        if (!/^https?:\/\//i.test(v("url"))) {
          avisar("O link precisa começar com http:// ou https://.", true);
          return false;
        }
        if (!v("nome") || !v("cat")) {
          avisar("Informe o nome e escolha uma categoria.", true);
          return false;
        }
        if (db!.canais.some((x) => x.id !== c?.id && x.url === v("url"))) {
          avisar("Este endereço já está cadastrado.", true);
          return false;
        }
        if (numero && rep) {
          avisar(`O número ${numero} já é de ${rep.nome}.`, true);
          return false;
        }
        return mudar(
          (d) => {
            const novo: Canal = {
              ...(c ?? {}),
              id: c?.id ?? idLivre(v("nome"), d.canais),
              nome: v("nome"),
              url: v("url"),
              ...(c && c.url !== v("url") ? { fonteEditada: true } : {}),
              tipo: v("tipo") as Tipo,
              cat: v("cat"),
              numero,
              regiao: v("regiao"),
              logo: v("logo"),
              desc: v("desc"),
            };
            if (f.get("geo")) novo.geo = true;
            else delete novo.geo;
            marcarKids(novo, f);
            const i = d.canais.findIndex((x) => x.id === c?.id);
            if (i >= 0) d.canais[i] = novo;
            else d.canais.push(novo);
          },
          c ? "Canal salvo." : "Canal adicionado.",
        );
      },
    });
  }
  function importar() {
    const lidos = lerM3U(m3u);
    const tem = new Set(db!.canais.map((c) => c.url));
    const novos = lidos.filter((x) => !tem.has(x.url) && tem.add(x.url));
    if (!lidos.length)
      return avisar("Não achei canais nesse texto. Confira se é uma lista M3U.", true);
    const quantos = (n: number) => (n === 1 ? "1 canal" : `${n} canais`);
    const mostrar = (
      titulo: string,
      canais: typeof lidos,
      total: number,
      recado: string,
      ver = false,
    ) =>
      setJanela({
        titulo,
        ok: ver ? "Ver e editar os canais" : "Pronto",
        so: true,
        corpo: <Importado canais={canais} total={total} recado={recado} />,
        ao: () => {
          setM3u("");
          if (!ver) return;
          setQ("");
          setCat("");
          setSituacao("");
          setOrdem("novos");
          setPag("canais");
        },
      });
    if (!novos.length)
      return mostrar(
        "Essa lista já está no player",
        lidos,
        db!.canais.length,
        "Todos os canais dela já tinham sido importados. Nada mudou.",
      );
    setJanela({
      titulo: `Importar ${quantos(novos.length)}?`,
      ok: "Importar canais",
      corpo: (
        <p>
          {lidos.length - novos.length} repetidos ficam de fora. Você é responsável por incluir
          apenas canais abertos.
        </p>
      ),
      ao: async () => {
        const salvo = await mudar(
          (d) => {
            let n = maiorNumero(d.canais);
            for (const x of novos) {
              let c = d.categorias.find((k) => slug(k.nome) === slug(x.grupo));
              if (!c)
                d.categorias.push((c = { id: idLivre(x.grupo, d.categorias), nome: x.grupo }));
              d.canais.push({
                id: idLivre(x.nome, d.canais),
                numero: x.tipo === "filme" ? 0 : ++n,
                nome: x.nome,
                cat: c.id,
                tipo: x.tipo,
                regiao: x.regiao,
                url: x.url,
                logo: x.logo,
                ...(x.serie ? { serie: x.serie, temp: x.temp ?? 1, ep: x.ep ?? 1 } : {}),
              });
            }
          },
          `Importação salva: ${quantos(novos.length)}.`,
        );
        if (salvo)
          mostrar(
            `Importação concluída: ${quantos(novos.length)}`,
            novos,
            db!.canais.length + novos.length,
            online
              ? "Já está publicado. O site, o PC e o Android recebem em até 15 segundos, ou ao abrir."
              : "Salvo só neste aparelho.",
            true,
          );
        // A janela continua aberta: ou mostra a confirmação, ou deixa tentar de novo.
        return false;
      },
    });
  }
  const nomear = (titulo: string, valor: string, ao: (v: string) => unknown) =>
    setJanela({
      titulo,
      ok: "Salvar",
      corpo: <Campo nome="nome" rotulo="Nome" defaultValue={valor} required autoFocus />,
      ao: (f) => ao(String(f.get("nome")).trim()),
    });
  const Selo = ({ c }: { c: Canal }) => {
    const s = saude[c.id];
    if (!s) return <span className="fraco">Não testado</span>;
    if (s.ok === null) return <span className="fraco">{s.motivo}</span>;
    return (
      <span className={"st " + (s.ok ? "ok" : "mal")}>
        {s.ok
          ? (s.motivo || "Sinal recebido") + (s.altura ? ` ${s.altura}p` : "")
          : "Falhou: " + s.motivo}
      </span>
    );
  };
  const Topo = ({ children }: { children?: ReactNode }) => (
    <header className="cab">
      <div className="cab-titulo">
        <h1>{PAGS.find((p) => p[0] === pag)![1]}</h1>
        <TelaCheiaPainel />
      </div>
      <div className="cab-acoes">{children}</div>
    </header>
  );

  const mesa: Mesa | null = vivo && {
    v: vivo,
    buscar: banco,
    acao,
    confirmar,
    janela: setJanela,
    avisar,
  };
  /** Páginas que só existem com o banco no ar. */
  const comBanco = (f: (m: Mesa) => ReactNode) => () => (
    <>
      <Topo />
      {mesa ? (
        f(mesa)
      ) : (
        <div className="bloco guia">
          <h2>Falta ligar o banco de dados</h2>
          <ol>
            <li>Abra o seu projeto no Supabase e entre em SQL Editor.</li>
            <li>Cole o arquivo iptvfeijo-banco.sql inteiro e clique em Run.</li>
            <li>Volte aqui e recarregue. O painel passa a pedir seu e-mail e sua senha.</li>
          </ol>
          <button className="b pri" onClick={() => location.reload()}>
            Já fiz, conferir de novo
          </button>
        </div>
      )}
    </>
  );

  const paginas: Record<Pag, () => ReactNode> = {
    geral: comBanco((m) => <Geral m={m} ir={setPag} />),
    aparelhos: comBanco((m) => <Aparelhos m={m} />),
    contas: comBanco((m) => <Contas m={m} />),
    historico: comBanco((m) => <Historico m={m} />),
    canais: () => (
      <>
        <Topo>
          <button className="b" disabled={!!teste} onClick={testarTodos}>
            {teste ? <LoaderCircle className="roda" /> : <Zap />}
            {teste
              ? `Testando ${teste[0]} de ${teste[1]}`
              : testados.length
                ? `Testar de novo (${falhas} sem resposta)`
                : "Testar todos"}
          </button>
          <button className="b" onClick={() => setPag("listas")}>
            <ListMusic /> Importar M3U
          </button>
          {online && (
            <button
              className="b"
              onClick={() =>
                setJanela({
                  titulo: "Sincronizar catálogo",
                  ok: "Sincronizar",
                  corpo: (
                    <p>
                      Adiciona os itens verificados e remove até três sinais com erro 404 repetido.
                      Canais personalizados e sinais alterados serão preservados.
                    </p>
                  ),
                  ao: async () => {
                    const previa = structuredClone(db);
                    const resumo = aplicarAtualizacaoCanais(previa, ORIGINAL);
                    return mudar((d) => {
                      aplicarAtualizacaoCanais(d, ORIGINAL);
                    }, `${resumo.adicionados} itens adicionados e ${resumo.removidos} removidos.`);
                  },
                })
              }
            >
              Sincronizar catálogo
            </button>
          )}
          <button className="b pri" onClick={() => editar()}>
            <Plus /> Adicionar canal
          </button>
        </Topo>
        <dl className="soma" aria-label="Itens cadastrados">
          <div>
            <dt>Cadastrados</dt>
            <dd>{db.canais.length}</dd>
          </div>
          {contar(db.canais).partes.map((p) => (
            <div key={p.id}>
              <dt>{p.nome}</dt>
              <dd>{p.n}</dd>
            </div>
          ))}
          <div>
            <dt>Novos em 7 dias</dt>
            <dd>{novos}</dd>
          </div>
          <div>
            <dt>Ocultos</dt>
            <dd>{db.canais.filter((c) => c.oculto).length}</dd>
          </div>
          <div>
            <dt>Nesta lista</dt>
            <dd>{filtrados.length}</dd>
          </div>
        </dl>
        <div className="peneira">
          <input
            type="search"
            aria-label="Buscar canais"
            placeholder="Buscar por nome, estado ou link"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Todas as categorias</option>
            {db.categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
          <select
            aria-label="Situação"
            value={situacao}
            onChange={(e) => setSituacao(e.target.value)}
          >
            <option value="">Todos</option>
            <option value="novo">Novos</option>
            <option value="oculto">Ocultos</option>
            <option value="mal">Com falha</option>
          </select>
          <select
            aria-label="Ordem"
            value={ordem}
            onChange={(e) => setOrdem(e.target.value as typeof ordem)}
          >
            <option value="novos">Mais novos primeiro</option>
            <option value="numero">Por número</option>
          </select>
        </div>
        {escolhidos.length > 0 ? (
          <div className="lote">
            <b>{plural(escolhidos.length, "marcado", "marcados")}</b>
            <button className="b per" onClick={removerMarcados}>
              <Trash2 /> Remover
            </button>
            <button
              className="ic"
              aria-label="Desmarcar todos"
              title="Desmarcar todos"
              onClick={() => setMarcados(new Set())}
            >
              <X />
            </button>
          </div>
        ) : (
          apagados.length > 0 && (
            <div className="lote">
              <b>{plural(apagados.length, "canal removido", "canais removidos")}</b>
              <button
                className="b"
                onClick={async () => {
                  const voltou = await mudar((d) => {
                    const tem = new Set(d.canais.map((c) => c.id));
                    for (const c of apagados)
                      if (!tem.has(c.id)) d.canais.push({ ...c, em: c.em ?? 0 });
                  }, "Os canais voltaram.");
                  if (voltou) setApagados([]);
                }}
              >
                <Undo2 /> Desfazer
              </button>
              <button
                className="ic"
                aria-label="Fechar aviso"
                title="Fechar aviso"
                onClick={() => setApagados([])}
              >
                <X />
              </button>
            </div>
          )
        )}
        {filtrados.length ? (
          <Tabela
            colunas={[
              <input
                key="todos"
                type="checkbox"
                className="marca-todos"
                aria-label={`Marcar os ${filtrados.length} desta lista`}
                title={`Marcar os ${filtrados.length} desta lista`}
                checked={todosMarcados}
                onChange={(e) => marcar(filtrados, e.target.checked)}
              />,
              "Nº",
              "Canal",
              "Categoria",
              "Tipo",
              "Sinal",
              "",
            ]}
          >
            {filtrados.slice(0, limite).map((c) => (
              <tr
                key={c.id}
                className={(c.oculto ? "off" : "") + (marcados.has(c.id) ? " sel" : "")}
              >
                <td>
                  <input
                    type="checkbox"
                    aria-label={"Marcar " + c.nome}
                    checked={marcados.has(c.id)}
                    onChange={(e) => marcar([c], e.target.checked)}
                  />
                </td>
                <td>{c.numero || "–"}</td>
                <td className="canal">
                  <button className="nome" title="Editar" onClick={() => editar(c)}>
                    {c.nome}
                  </button>
                  {ehNovo(c) && (
                    <span
                      className="novo"
                      title={"Adicionado em " + new Date(c.em!).toLocaleString("pt-BR")}
                    >
                      Novo
                    </span>
                  )}
                  <small title={c.url}>{c.url}</small>
                </td>
                <td>{db.categorias.find((x) => x.id === c.cat)?.nome}</td>
                <td>{TIPOS[c.tipo]}</td>
                <td>
                  {testaveis.includes(c) ? (
                    <Selo c={c} />
                  ) : (
                    <span className="fraco">Sem teste</span>
                  )}
                </td>
                <td className="ac">
                  <AcoesPrevia canal={c} abrir={reproduzir} />
                  {testaveis.includes(c) && (
                    <button
                      className="ic"
                      aria-label={"Testar " + c.nome}
                      title="Testar"
                      onClick={async () => {
                        avisar("Testando " + c.nome + "…");
                        const r = await testar(c);
                        setSaude((s) => ({ ...s, [c.id]: r }));
                        avisar(c.nome + " • " + (r.motivo || "Sinal recebido"), r.ok === false);
                      }}
                    >
                      <Zap />
                    </button>
                  )}
                  <button
                    className="ic"
                    aria-label={(c.oculto ? "Mostrar " : "Ocultar ") + c.nome}
                    title={c.oculto ? "Mostrar no player" : "Ocultar do player"}
                    onClick={() =>
                      mudar(
                        (d) => {
                          const x = d.canais.find((y) => y.id === c.id)!;
                          if (x.oculto) delete x.oculto;
                          else x.oculto = true;
                        },
                        c.oculto ? c.nome + " voltou ao player." : c.nome + " ficou oculto.",
                      )
                    }
                  >
                    {c.oculto ? <EyeOff /> : <Eye />}
                  </button>
                  <button
                    className="ic"
                    aria-label={"Editar " + c.nome}
                    title="Editar"
                    onClick={() => editar(c)}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="ic per"
                    aria-label={"Apagar " + c.nome}
                    title="Apagar"
                    onClick={() =>
                      confirmar(
                        `Apagar ${c.nome}?`,
                        "O canal sai do player e da playlist.",
                        "Apagar canal",
                        async () => {
                          const salvo = await mudar((d) => {
                            d.canais = d.canais.filter((y) => y.id !== c.id);
                          }, c.nome + " foi apagado.");
                          if (salvo) {
                            setApagados([c]);
                            setMarcados(new Set());
                          }
                          return salvo;
                        },
                      )
                    }
                  >
                    <Trash2 />
                  </button>
                </td>
              </tr>
            ))}
            {filtrados.length > limite && (
              <tr>
                <td colSpan={7}>
                  <button className="b" onClick={() => setLimite(limite + 200)}>
                    Mostrar mais {filtrados.length - limite}
                  </button>
                </td>
              </tr>
            )}
          </Tabela>
        ) : (
          <p className="nada">
            Nenhum canal com esse filtro. Limpe a busca ou escolha outra categoria.
          </p>
        )}
      </>
    ),
    titulos: () => (
      <Titulos
        db={db}
        reproduzir={reproduzir}
        mudar={mudar}
        janela={setJanela}
        confirmar={confirmar}
        avisar={avisar}
      />
    ),
    categorias: () => (
      <>
        <Topo>
          <button
            className="b pri"
            onClick={() =>
              nomear("Nova categoria", "", (v) =>
                mudar(
                  (d) => d.categorias.push({ id: idLivre(v, d.categorias), nome: v }),
                  "Categoria criada.",
                ),
              )
            }
          >
            <Plus /> Nova categoria
          </button>
        </Topo>
        <Tabela colunas={["Nome", "Canais", ""]}>
          {db.categorias.map((c, i) => {
            const n = db.canais.filter((x) => x.cat === c.id).length;
            const mover = (p: number) =>
              mudar((d) => {
                const [x] = d.categorias.splice(i, 1);
                d.categorias.splice(i + p, 0, x!);
              }, "Ordem salva.");
            return (
              <tr key={c.id}>
                <td>
                  <b>{c.nome}</b>
                </td>
                <td>{n}</td>
                <td className="ac">
                  <button className="b" disabled={!i} onClick={() => mover(-1)}>
                    Subir
                  </button>
                  <button
                    className="b"
                    disabled={i === db.categorias.length - 1}
                    onClick={() => mover(1)}
                  >
                    Descer
                  </button>
                  <button
                    className="ic"
                    aria-label={"Renomear " + c.nome}
                    title="Renomear"
                    onClick={() =>
                      nomear("Renomear categoria", c.nome, (v) =>
                        mudar((d) => {
                          d.categorias[i]!.nome = v;
                        }),
                      )
                    }
                  >
                    <Pencil />
                  </button>
                  <button
                    className="ic per"
                    aria-label={"Apagar " + c.nome}
                    title="Apagar"
                    onClick={() =>
                      confirmar(
                        `Apagar ${c.nome}?`,
                        n
                          ? `Os ${n} canais desta categoria também serão apagados.`
                          : "A categoria está vazia.",
                        "Apagar categoria",
                        () =>
                          mudar((d) => {
                            d.categorias = d.categorias.filter((x) => x.id !== c.id);
                            d.canais = d.canais.filter((x) => x.cat !== c.id);
                          }, "Categoria apagada."),
                      )
                    }
                  >
                    <Trash2 />
                  </button>
                </td>
              </tr>
            );
          })}
        </Tabela>
      </>
    ),
    listas: () => (
      <>
        <Topo>
          <button
            className="b"
            onClick={() =>
              baixar(
                "feijoflix.m3u",
                escreverM3U(db.canais, db.categorias, PUBLICO),
                "audio/x-mpegurl",
              )
            }
          >
            Baixar minha lista
          </button>
        </Topo>
        <Bloco titulo="Importar canais">
          <p>
            Inclua só canais abertos. Links repetidos ficam de fora, e grupos novos viram
            categorias.
          </p>
          <div className="junto">
            <input
              type="url"
              aria-label="Endereço da lista"
              placeholder="https://exemplo.com/lista.m3u"
              value={m3uUrl}
              onChange={(e) => setM3uUrl(e.target.value)}
            />
            <button
              className="b"
              disabled={!m3uUrl.trim()}
              onClick={async () => {
                try {
                  setM3u("");
                  const resposta = await fetch(m3uUrl.trim(), { cache: "no-store" });
                  if (!resposta.ok) throw new Error();
                  const texto = await resposta.text();
                  if (!lerM3U(texto).length) throw new Error();
                  setM3u(texto);
                  avisar("Lista carregada. Confira e importe.");
                } catch {
                  avisar("Não consegui baixar daqui. Baixe o arquivo e envie abaixo.", true);
                }
              }}
            >
              Buscar lista
            </button>
            <label className="b arquivo">
              Escolher listas
              <input
                type="file"
                multiple
                accept=".m3u,.m3u8,.txt"
                onChange={async (e) => {
                  const arquivos = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (!arquivos.length) return;
                  try {
                    setM3u((await Promise.all(arquivos.map((a) => a.text()))).join("\n"));
                  } catch {
                    avisar("Falha ao ler as listas selecionadas.", true);
                  }
                }}
              />
            </label>
          </div>
          <textarea
            aria-label="Conteúdo da lista"
            placeholder={'#EXTM3U\n#EXTINF:-1 group-title="Notícias",Nome do canal\nhttps://…'}
            value={m3u}
            onChange={(e) => setM3u(e.target.value)}
          />
          <button className="b pri" disabled={!m3u.trim()} onClick={importar}>
            Importar canais
          </button>
        </Bloco>
      </>
    ),
    player: () => {
      const cs: [keyof Config, string][] = [
        ["nome", "Nome do player"],
        ["frase", "Frase de abertura"],
        ["dev", "Desenvolvedor"],
        ["dono", "Dono da plataforma"],
        ["contato", "Contato na tela Sobre (WhatsApp ou e-mail)"],
      ];
      return (
        <>
          <Topo />
          <form
            className="bloco campos"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void mudar((d) => {
                for (const [k] of cs) d.config[k] = String(f.get(k)).trim();
                d.config.skin = String(f.get("skin"));
              }, "Player atualizado.");
            }}
          >
            <div className="duas">
              {cs.map(([k, t]) => (
                <Campo
                  key={k}
                  nome={k}
                  rotulo={t}
                  defaultValue={db.config[k]}
                  required={k === "nome"}
                />
              ))}
              <label>
                Skin inicial
                <select name="skin" defaultValue={db.config.skin}>
                  {SKINS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="fraco">Cada pessoa ainda pode trocar a skin no próprio aparelho.</p>
            <button className="b pri">Salvar mudanças</button>
          </form>
        </>
      );
    },
    seguranca: () => (
      <>
        <Topo />
        {mesa && <Seguranca m={mesa} />}
        <div className="duplo">
          <Bloco titulo="Cópia de segurança">
            <p>Guarda canais, categorias e textos do player em um arquivo.</p>
            <button
              className="b"
              onClick={() =>
                baixar(
                  "feijoflix-copia.json",
                  JSON.stringify(soCatalogo(db), null, 1),
                  "application/json",
                )
              }
            >
              Baixar cópia
            </button>
            <label className="b arquivo">
              Restaurar de um arquivo
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const campo = e.target;
                  try {
                    const j = JSON.parse(await campo.files![0]!.text()) as Catalogo;
                    if (!Array.isArray(j.canais) || !Array.isArray(j.categorias) || !j.config)
                      throw new Error();
                    confirmar(
                      "Restaurar esta cópia?",
                      `Ela troca os ${db.canais.length} canais atuais por ${j.canais.length}. Os códigos não mudam.`,
                      "Restaurar cópia",
                      () =>
                        mudar((d) => {
                          Object.assign(d, soCatalogo(j));
                          d.canais = d.canais.map((c) => ({ ...c, em: c.em ?? 0 }));
                        }, "Cópia restaurada."),
                    );
                  } catch {
                    avisar("Esse arquivo não é uma cópia do player.", true);
                  }
                  campo.value = "";
                }}
              />
            </label>
          </Bloco>
          {(!online || !!vivo?.catalogo) && (
            <Bloco titulo="Voltar ao original">
              <p>Desfaz as mudanças de canais e textos.</p>
              <button
                className="b per"
                onClick={() =>
                  confirmar(
                    "Voltar ao catálogo original?",
                    "As mudanças de canais, categorias e textos serão perdidas.",
                    "Voltar ao original",
                    async () => {
                      if (online) {
                        const r = await acao("tv_catalogo_salvar", { p_dados: null }, "Pronto.");
                        if (r === undefined) return false;
                        gravar("cache", null);
                        gravar("cache.versao", null);
                        Nucleo.db = ORIGINAL;
                      } else gravar("db", null);
                      await abrir();
                      avisar("Catálogo original de volta.");
                      return true;
                    },
                  )
                }
              >
                Voltar ao original
              </button>
            </Bloco>
          )}
        </div>
      </>
    ),
  };
  return (
    <div id="painel">
      <aside inert={previa?.grande}>
        <Marca nome={db.config.nome} href="/" />
        <nav>
          {PAGS.map(([id, nome, Icone]) => (
            <button
              key={id}
              className={id === pag ? "on" : ""}
              aria-current={id === pag ? "page" : undefined}
              onClick={() => {
                fecharPrevia();
                setPag(id);
              }}
            >
              <Icone /> <span>{nome}</span>
              {id === "canais" && novos > 0 && (
                <b className="novo" title="Adicionados nos últimos 7 dias">
                  {plural(novos, "novo", "novos")}
                </b>
              )}
            </button>
          ))}
        </nav>
        {vivo && (
          <p className={"estado" + (atrasado ? " mal" : "")} role="status">
            <i className={"ponto" + (atrasado ? "" : " on")} />
            {atrasado ? "Sem resposta do banco" : "Ao vivo"}
          </p>
        )}
        <button className="sair" onClick={sair}>
          <LogOut /> <span>Sair</span>
        </button>
        <p>
          Por <b>{db.config.dev}</b>
        </p>
      </aside>
      <main key={pag} inert={previa?.grande}>
        {paginas[pag]()}
      </main>
      {ativo && previa && (
        <PreviaCanal canal={ativo} grande={previa.grande} mudar={ampliar} fechar={fecharPrevia} />
      )}
      {janela && (
        <Dialogo erro={nota?.mal ? nota.t : ""} j={janela} fechar={() => setJanela(null)} />
      )}
      <div className={"aviso" + (nota ? " on" : "") + (nota?.mal ? " mal" : "")} role="status">
        {nota?.t}
      </div>
    </div>
  );
}
