/* Painel do dono. Com servidor, tudo vale para todos os aparelhos; sem servidor, só para este. */
import {
  ArrowLeft,
  Eye,
  EyeOff,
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
  Tv,
  Zap,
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
import { semAcento } from "../contexto";
import { escreverM3U, lerM3U } from "../m3u";
import {
  codigoLocal,
  codigosDeFabrica,
  gravar,
  iniciar,
  ler,
  Nucleo,
  ORIGINAL,
  pedir,
} from "../nucleo";
import { ligarOffline } from "../offline";
import { Marca } from "../pecas";
import { foto, SKINS } from "../skins";
import type { Canal, Catalogo, Config, Tipo } from "../tipos";
import "./painel.css";

interface Codigo {
  codigo: string;
  nome: string;
  limite: number;
  ativo: boolean;
  dono?: boolean;
}
interface Aparelho {
  id: string;
  nome: string;
  codigo: string;
  em: string;
  visto: string;
}
interface Tudo extends Catalogo {
  codigos: Codigo[];
  aparelhos: Aparelho[];
}
interface Saude {
  ok: boolean;
  motivo?: string;
  altura?: number;
}
type Pag =
  "geral" | "canais" | "categorias" | "listas" | "codigos" | "aparelhos" | "player" | "seguranca";
const PAGS: [Pag, string, LucideIcon][] = [
  ["geral", "Visão geral", LayoutDashboard],
  ["codigos", "Códigos", KeyRound],
  ["canais", "Canais", Tv],
  ["categorias", "Categorias", Shapes],
  ["listas", "Listas M3U", ListMusic],
  ["aparelhos", "Aparelhos", MonitorSmartphone],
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
const slug = (s: string) =>
  semAcento(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "item";
function idLivre(s: string, usados: { id: string }[]) {
  const u = new Set(usados.map((x) => x.id));
  const b = slug(s);
  let i = b;
  for (let n = 2; u.has(i); n++) i = `${b}-${n}`;
  return i;
}
const soCatalogo = (d: Catalogo): Catalogo => ({
  versao: 1,
  config: d.config,
  categorias: d.categorias,
  canais: d.canais,
});
const maiorNumero = (l: Canal[]) => l.reduce((n, c) => Math.max(n, c.numero || 0), 0);
function baixar(nome: string, texto: string, tipo: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const lerToken = () => sessionStorage.getItem("envira.token") ?? "";
const quando = (s: string) =>
  new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/* ---------- entrada ---------- */
function Entrada({ cfg, ao }: { cfg: Config; ao: () => Promise<void> }) {
  const [codigo, setCodigo] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setIndo(true);
    try {
      if (Nucleo.online) {
        const r = await pedir<{ token: string }>("/api/admin/entrar", {
          metodo: "POST",
          corpo: { codigo },
        });
        sessionStorage.setItem("envira.token", r.token);
      } else if (!codigoLocal(codigo)?.dono)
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
        <Marca nome={cfg.nome} />
        <div>
          <h1>Olá, {cfg.dono.split(" ")[0]}.</h1>
          <p>Seu painel está a um passo.</p>
          {barras.map(([t, q], i) => (
            <div className="medida" key={t} style={{ animationDelay: `${0.15 + i * 0.1}s` }}>
              <span>
                {t} <b>{q}</b>
              </span>
              <i style={{ width: `${(q / maior) * 100}%`, animationDelay: `${0.4 + i * 0.12}s` }} />
            </div>
          ))}
          <p className="fraco">
            Desenvolvido por {cfg.dev}, {cfg.cidade}
          </p>
        </div>
      </section>
      <form className="acesso" onSubmit={entrar}>
        <span className="cadeado">
          <ShieldCheck />
        </span>
        <h2>Painel do dono</h2>
        <p>Códigos, canais e aparência do {cfg.nome}.</p>
        <label htmlFor="cod">Código do dono</label>
        <div className="senha">
          <KeyRound aria-hidden="true" />
          <input
            id="cod"
            autoFocus
            type={ver ? "text" : "password"}
            inputMode="numeric"
            maxLength={6}
            autoComplete="current-password"
            required
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
          />
          <button
            type="button"
            className="ic"
            aria-label={ver ? "Esconder código" : "Mostrar código"}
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
interface Janela {
  titulo: string;
  ok: string;
  corpo: ReactNode;
  perigo?: boolean;
  /** false mantém a janela aberta. */
  ao: (f: FormData) => Promise<unknown> | unknown;
}
function Dialogo({ j, fechar }: { j: Janela; fechar: () => void }) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => r.current?.showModal(), []);
  return (
    <dialog ref={r} className="janela" onClose={fechar}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if ((await j.ao(new FormData(e.currentTarget))) !== false) r.current?.close();
        }}
      >
        <h2>{j.titulo}</h2>
        {j.corpo}
        <footer>
          <button type="button" className="b" onClick={() => r.current?.close()}>
            Cancelar
          </button>
          <button className={"b " + (j.perigo ? "per" : "pri")}>{j.ok}</button>
        </footer>
      </form>
    </dialog>
  );
}
const Campo = ({
  nome,
  rotulo,
  ...o
}: { nome: string; rotulo: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <label>
    {rotulo}
    <input name={nome} {...o} />
  </label>
);
const Bloco = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="bloco">
    <h2>{titulo}</h2>
    {children}
  </section>
);
const Tabela = ({ colunas, children }: { colunas: string[]; children: ReactNode }) => (
  <div className="tabela">
    <table>
      <thead>
        <tr>
          {colunas.map((c, i) => (
            <th key={i}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

export default function Painel() {
  const [pronto, setPronto] = useState(false);
  const [db, setDb] = useState<Tudo | null>(null);
  const [pag, setPag] = useState<Pag>("geral");
  const [nota, setNota] = useState<{ t: string; mal: boolean } | null>(null);
  const [janela, setJanela] = useState<Janela | null>(null);
  const [saude, setSaude] = useState<Record<string, Saude>>({});
  const [teste, setTeste] = useState<[number, number] | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [situacao, setSituacao] = useState("");
  const [limite, setLimite] = useState(80);
  const [m3u, setM3u] = useState("");
  const [m3uUrl, setM3uUrl] = useState("");
  const [conferir, setConferir] = useState("");
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const online = Nucleo.online;

  const avisar = useCallback((t: string, mal = false) => {
    setNota({ t, mal });
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => setNota(null), mal ? 6000 : 3000);
  }, []);
  const api = useCallback(
    async <T,>(metodo: string, caminho: string, corpo?: unknown): Promise<T> => {
      try {
        return await pedir<T>("/api/admin/" + caminho, {
          metodo,
          corpo,
          token: lerToken(),
          espera: 45000,
        });
      } catch (e) {
        if ((e as { status?: number }).status === 401) {
          sessionStorage.removeItem("envira.token");
          setDb(null);
        }
        throw e;
      }
    },
    [],
  );
  const abrir = useCallback(async () => {
    setDb(
      Nucleo.online
        ? await api<Tudo>("GET", "tudo")
        : {
            ...structuredClone(ler<Catalogo | null>("db", null) ?? ORIGINAL),
            codigos: [],
            aparelhos: [],
          },
    );
  }, [api]);
  useEffect(ligarOffline, []);
  useEffect(() => {
    void iniciar().then(async () => {
      if (Nucleo.online && lerToken()) await abrir().catch(() => {});
      setPronto(true);
    });
  }, [abrir]);

  /** Aplica a mudança numa cópia e só troca se for salva. */
  async function mudar(f: (d: Tudo) => void, ok = "Salvo.") {
    const novo = structuredClone(db!);
    f(novo);
    try {
      if (online) await api("PUT", "catalogo", soCatalogo(novo));
      else if (!gravar("db", soCatalogo(novo)))
        throw new Error("Este navegador não deixou salvar. A memória pode estar cheia.");
      setDb(novo);
      avisar(ok);
      return true;
    } catch (e) {
      avisar((e as Error).message, true);
      return false;
    }
  }
  async function acao<T>(metodo: string, caminho: string, corpo: unknown, ok: (r: T) => string) {
    try {
      const r = await api<T>(metodo, caminho, corpo);
      setDb(await api<Tudo>("GET", "tudo"));
      avisar(ok(r));
      return true;
    } catch (e) {
      avisar((e as Error).message, true);
      return false;
    }
  }
  const sair = () => {
    if (online) void api("POST", "sair", {}).catch(() => {});
    sessionStorage.removeItem("envira.token");
    setDb(null);
  };
  const confirmar = (titulo: string, texto: string, ok: string, ao: () => unknown) =>
    setJanela({ titulo, ok, perigo: true, corpo: <p>{texto}</p>, ao: () => void ao() });

  const filtrados = useMemo(() => {
    const t = semAcento(q.trim());
    return (db?.canais ?? [])
      .filter(
        (c) =>
          (!cat || c.cat === cat) &&
          (!t || semAcento(`${c.nome} ${c.regiao} ${c.url}`).includes(t)) &&
          (!situacao || (situacao === "oculto" ? c.oculto : saude[c.id]?.ok === false)),
      )
      .sort((a, b) => a.numero - b.numero);
  }, [db, q, cat, situacao, saude]);

  if (!pronto) return <div id="painel" />;
  if (!db)
    return (
      <div id="painel">
        <Entrada cfg={Nucleo.db.config} ao={abrir} />
      </div>
    );

  const conta = (t: Tipo) => db.canais.filter((c) => c.tipo === t).length;
  const testaveis = db.canais.filter(
    (c) => c.tipo === "tv" || c.tipo === "radio" || c.tipo === "filme",
  );
  const testados = Object.values(saude);
  const falhas = testados.filter((s) => !s.ok).length;

  async function testar(c: Canal): Promise<Saude> {
    try {
      if (online) return await api<Saude>("POST", "testar", { url: c.url });
      const r = await fetch(c.url, { signal: AbortSignal.timeout(12000) });
      void r.body?.cancel();
      return { ok: r.ok, motivo: "HTTP " + r.status };
    } catch (e) {
      return { ok: false, motivo: online ? (e as Error).message : "o navegador não alcançou" };
    }
  }
  async function testarTodos() {
    const fila = [...testaveis];
    let feitos = 0;
    setTeste([0, fila.length]);
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        for (let c = fila.shift(); c; c = fila.shift()) {
          const r = await testar(c);
          const id = c.id;
          setSaude((s) => ({ ...s, [id]: r }));
          setTeste([++feitos, testaveis.length]);
        }
      }),
    );
    setTeste(null);
    avisar("Teste terminado.");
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
              min={1}
              max={999}
              defaultValue={n.numero}
            />
            <Campo nome="regiao" rotulo="Estado ou país" defaultValue={n.regiao} />
          </div>
          <Campo nome="logo" rotulo="Link do logotipo (opcional)" defaultValue={n.logo} />
          <Campo nome="desc" rotulo="Descrição (opcional)" defaultValue={n.desc} />
          <label className="marcar">
            <input type="checkbox" name="geo" defaultChecked={!!n.geo} /> Só abre no Brasil
          </label>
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
              tipo: v("tipo") as Tipo,
              cat: v("cat"),
              numero,
              regiao: v("regiao"),
              logo: v("logo"),
              desc: v("desc"),
            };
            if (f.get("geo")) novo.geo = true;
            else delete novo.geo;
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
    if (!novos.length)
      return avisar(`Todos os ${lidos.length} canais dessa lista já estão no player.`);
    setJanela({
      titulo: `Importar ${novos.length} canais?`,
      ok: "Importar canais",
      corpo: (
        <p>
          {lidos.length - novos.length} repetidos ficam de fora. Você é responsável por incluir
          apenas canais abertos.
        </p>
      ),
      ao: () =>
        mudar((d) => {
          let n = maiorNumero(d.canais);
          for (const x of novos) {
            let c = d.categorias.find((k) => slug(k.nome) === slug(x.grupo));
            if (!c) d.categorias.push((c = { id: idLivre(x.grupo, d.categorias), nome: x.grupo }));
            d.canais.push({
              id: idLivre(x.nome, d.canais),
              numero: ++n,
              nome: x.nome,
              cat: c.id,
              tipo: x.tipo,
              regiao: x.regiao,
              url: x.url,
              logo: x.logo,
            });
          }
        }, `${novos.length} canais importados.`),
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
    return (
      <span className={"st " + (s.ok ? "ok" : "mal")}>
        {s.ok ? "No ar" + (s.altura ? ` ${s.altura}p` : "") : "Falhou: " + s.motivo}
      </span>
    );
  };
  const Topo = ({ children }: { children?: ReactNode }) => (
    <header className="cab">
      <h1>{PAGS.find((p) => p[0] === pag)![1]}</h1>
      <div>{children}</div>
    </header>
  );

  const paginas: Record<Pag, () => ReactNode> = {
    geral: () => (
      <>
        <Topo>
          <a className="b" href="/">
            <Play /> Abrir o player
          </a>
        </Topo>
        <div className={"modo" + (online ? " on" : "")}>
          {online
            ? "Conectado ao servidor. O que você muda aqui aparece em todos os aparelhos."
            : "Sem servidor: o que você muda aqui vale só neste aparelho."}
        </div>
        <div className="numeros">
          {(
            [
              ["TV ao vivo", conta("tv")],
              ["Rádios", conta("radio")],
              ["Filmes e desenhos", conta("filme")],
              ["Canais do YouTube", conta("youtube")],
              ["Atalhos oficiais", conta("site")],
              ...(online
                ? ([
                    ["Códigos ativos", db.codigos.filter((c) => c.ativo).length],
                    ["Aparelhos", db.aparelhos.length],
                  ] as [string, number][])
                : []),
            ] as [string, number][]
          ).map(([t, n], i) => (
            <div key={t} style={{ animationDelay: `${i * 50}ms` }}>
              <b>{n}</b>
              <span>{t}</span>
            </div>
          ))}
        </div>
        <Bloco titulo="Saúde dos canais">
          <p>
            {teste
              ? `Testando ${teste[0]} de ${teste[1]}…`
              : testados.length
                ? `${testados.length} testados. ${falhas} sem resposta.`
                : "Teste os sinais e veja quais pararam de responder."}
          </p>
          <div className="trilha">
            <i
              style={{
                width: `${teste ? (teste[0] / teste[1]) * 100 : testados.length ? 100 : 0}%`,
              }}
            />
          </div>
          <button className="b pri" disabled={!!teste} onClick={testarTodos}>
            {teste ? <LoaderCircle className="roda" /> : <Zap />} Testar todos
          </button>
          {falhas > 0 && (
            <button
              className="b"
              onClick={() => {
                setSituacao("mal");
                setPag("canais");
              }}
            >
              Ver os que falharam
            </button>
          )}
          {!online && (
            <p className="fraco">
              Alguns sinais bloqueiam o teste pelo navegador, mesmo funcionando no player.
            </p>
          )}
        </Bloco>
      </>
    ),
    codigos: () => (
      <>
        <Topo>
          {online && (
            <button
              className="b pri"
              onClick={() =>
                setJanela({
                  titulo: "Criar código",
                  ok: "Criar código",
                  corpo: (
                    <div className="campos">
                      <Campo
                        nome="nome"
                        rotulo="Para quem é"
                        placeholder="Sala da Maria"
                        required
                        autoFocus
                      />
                      <Campo
                        nome="codigo"
                        rotulo="Código de 6 números"
                        inputMode="numeric"
                        pattern="\d{6}"
                        maxLength={6}
                        placeholder="Vazio: o sistema sorteia"
                      />
                      <Campo
                        nome="limite"
                        rotulo="Quantos aparelhos (0 = sem limite)"
                        type="number"
                        min={0}
                        defaultValue={1}
                      />
                    </div>
                  ),
                  ao: (f) =>
                    acao<{ codigo: string }>(
                      "POST",
                      "codigos",
                      Object.fromEntries(f),
                      (r) => "Código criado: " + r.codigo,
                    ),
                })
              }
            >
              <Plus /> Criar código
            </button>
          )}
        </Topo>
        {online ? (
          <Tabela colunas={["Código", "Para quem", "Aparelhos", "Situação", ""]}>
            {db.codigos.map((c) => {
              const n = db.aparelhos.filter((a) => a.codigo === c.codigo).length;
              return (
                <tr key={c.codigo} className={c.ativo ? "" : "off"}>
                  <td className="cod">{c.codigo}</td>
                  <td>{c.nome}</td>
                  <td>{n + (c.limite ? " de " + c.limite : ", sem limite")}</td>
                  <td>
                    <span className={"st " + (c.ativo ? "ok" : "mal")}>
                      {c.dono ? "Dono" : c.ativo ? "Ativo" : "Desativado"}
                    </span>
                  </td>
                  <td className="ac">
                    {!c.dono && (
                      <>
                        <button
                          className="b"
                          onClick={() =>
                            acao("PUT", "codigos", { codigo: c.codigo, ativo: !c.ativo }, () =>
                              c.ativo ? "Código desativado." : "Código ativado.",
                            )
                          }
                        >
                          {c.ativo ? "Desativar" : "Ativar"}
                        </button>
                        <button
                          className="ic per"
                          aria-label={"Apagar código " + c.codigo}
                          onClick={() =>
                            confirmar(
                              `Apagar o código ${c.codigo}?`,
                              n
                                ? `Os ${n} aparelhos que usam este código vão pedir ativação de novo.`
                                : "Ninguém está usando este código.",
                              "Apagar código",
                              () =>
                                acao(
                                  "DELETE",
                                  "codigos",
                                  { codigo: c.codigo },
                                  () => "Código apagado.",
                                ),
                            )
                          }
                        >
                          <Trash2 />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </Tabela>
        ) : (
          <>
            <div className="modo">
              O site ainda não tem banco de dados. Por isso, criar, bloquear e contar códigos fica
              desligado. Os códigos que já existem funcionam.
            </div>
            <div className="numeros">
              <div>
                <b>{codigosDeFabrica}</b>
                <span>Códigos para entregar</span>
              </div>
              <div>
                <b>1</b>
                <span>Código do dono</span>
              </div>
            </div>
            <Bloco titulo="Conferir um código">
              <p>Digite os 6 números para saber se o código é aceito pelo player.</p>
              <div className="junto">
                <input
                  aria-label="Código para conferir"
                  inputMode="numeric"
                  maxLength={6}
                  value={conferir}
                  onChange={(e) => setConferir(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                />
                {conferir.length === 6 &&
                  (() => {
                    const c = codigoLocal(conferir);
                    return (
                      <span className={"st " + (c ? "ok" : "mal")}>
                        {c ? (c.dono ? "Código do dono" : "Código válido") : "Código não existe"}
                      </span>
                    );
                  })()}
              </div>
            </Bloco>
          </>
        )}
      </>
    ),
    canais: () => (
      <>
        <Topo>
          <button className="b pri" onClick={() => editar()}>
            <Plus /> Adicionar canal
          </button>
        </Topo>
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
            <option value="oculto">Ocultos</option>
            <option value="mal">Com falha</option>
          </select>
        </div>
        {filtrados.length ? (
          <Tabela colunas={["Nº", "Canal", "Categoria", "Tipo", "Sinal", ""]}>
            {filtrados.slice(0, limite).map((c) => (
              <tr key={c.id} className={c.oculto ? "off" : ""}>
                <td>{c.numero}</td>
                <td className="canal">
                  <b>{c.nome}</b>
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
                  {testaveis.includes(c) && (
                    <button
                      className="ic"
                      aria-label={"Testar " + c.nome}
                      title="Testar"
                      onClick={async () => {
                        avisar("Testando " + c.nome + "…");
                        const r = await testar(c);
                        setSaude((s) => ({ ...s, [c.id]: r }));
                        avisar(r.ok ? c.nome + " está no ar." : c.nome + " não respondeu.", !r.ok);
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
                        () =>
                          mudar((d) => {
                            d.canais = d.canais.filter((y) => y.id !== c.id);
                          }, c.nome + " foi apagado."),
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
                <td colSpan={6}>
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
                "iptvfeijo.m3u",
                escreverM3U(
                  db.canais.map((c) =>
                    c.logo?.startsWith("/") ? { ...c, logo: location.origin + c.logo } : c,
                  ),
                  db.categorias,
                ),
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
                  setM3u(
                    online
                      ? (await api<{ texto: string }>("POST", "baixar", { url: m3uUrl.trim() }))
                          .texto
                      : await (await fetch(m3uUrl.trim())).text(),
                  );
                  avisar("Lista carregada. Confira e importe.");
                } catch (e) {
                  avisar(
                    online
                      ? (e as Error).message
                      : "Não consegui baixar daqui. Baixe o arquivo e envie abaixo.",
                    true,
                  );
                }
              }}
            >
              Buscar lista
            </button>
            <label className="b arquivo">
              Escolher arquivo
              <input
                type="file"
                accept=".m3u,.m3u8,.txt"
                onChange={async (e) => {
                  const a = e.target.files?.[0];
                  if (a) setM3u(await a.text());
                }}
              />
            </label>
          </div>
          <textarea
            aria-label="Conteúdo da lista"
            placeholder={'#EXTM3U\n#EXTINF:-1 group-title="Acre",Nome do canal\nhttps://…'}
            value={m3u}
            onChange={(e) => setM3u(e.target.value)}
          />
          <button className="b pri" disabled={!m3u.trim()} onClick={importar}>
            Importar canais
          </button>
        </Bloco>
        {online && (
          <Bloco titulo="Playlist pública">
            <p>Este endereço funciona em qualquer aplicativo que aceite lista M3U.</p>
            <input
              readOnly
              value={Nucleo.base + "/playlist.m3u"}
              aria-label="Endereço da playlist"
              onFocus={(e) => e.target.select()}
            />
          </Bloco>
        )}
      </>
    ),
    aparelhos: () => (
      <>
        <Topo />
        {!online ? (
          <div className="modo">
            A lista de aparelhos ativados precisa de um banco de dados. O site ainda não tem um.
          </div>
        ) : !db.aparelhos.length ? (
          <p className="nada">
            Quando alguém digitar um código no player, o aparelho aparece aqui.
          </p>
        ) : (
          <Tabela colunas={["Aparelho", "Código", "Ativado em", "Visto por último", ""]}>
            {db.aparelhos.map((a) => (
              <tr key={a.id}>
                <td className="canal">
                  <b>{a.nome}</b>
                  <small>{a.id}</small>
                </td>
                <td className="cod">{a.codigo}</td>
                <td>{quando(a.em)}</td>
                <td>{quando(a.visto)}</td>
                <td className="ac">
                  <button
                    className="b"
                    onClick={() =>
                      confirmar(
                        "Remover este aparelho?",
                        "Ele vai pedir um código na próxima vez que abrir.",
                        "Remover aparelho",
                        () => acao("DELETE", "aparelhos", { id: a.id }, () => "Aparelho removido."),
                      )
                    }
                  >
                    Remover
                  </button>
                </td>
              </tr>
            ))}
          </Tabela>
        )}
      </>
    ),
    player: () => {
      const cs: [keyof Config, string][] = [
        ["nome", "Nome do player"],
        ["frase", "Frase de abertura"],
        ["dev", "Desenvolvedor"],
        ["dono", "Dono da plataforma"],
        ["cidade", "Cidade"],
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
        {online && (
          <Bloco titulo="Código do dono">
            <p>Ele abre este painel. Para quem assiste, crie outros em Códigos.</p>
            <form
              className="junto"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api("POST", "dono", {
                    novo: String(new FormData(e.currentTarget).get("novo")),
                  });
                  avisar("Código trocado. Entre de novo.");
                  sair();
                } catch (x) {
                  avisar((x as Error).message, true);
                }
              }}
            >
              <input
                name="novo"
                aria-label="Novo código"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                placeholder="6 números"
                required
              />
              <button className="b">Trocar código</button>
            </form>
          </Bloco>
        )}
        <Bloco titulo="Cópia de segurança">
          <p>Guarda canais, categorias e textos do player em um arquivo.</p>
          <button
            className="b"
            onClick={() =>
              baixar(
                "iptvfeijo-copia.json",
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
                    () => mudar((d) => Object.assign(d, soCatalogo(j)), "Cópia restaurada."),
                  );
                } catch {
                  avisar("Esse arquivo não é uma cópia do player.", true);
                }
                campo.value = "";
              }}
            />
          </label>
        </Bloco>
        {!online && (
          <Bloco titulo="Voltar ao original">
            <p>Desfaz as mudanças feitas neste aparelho.</p>
            <button
              className="b per"
              onClick={() =>
                confirmar(
                  "Voltar ao catálogo original?",
                  "As mudanças feitas neste aparelho serão perdidas.",
                  "Voltar ao original",
                  async () => {
                    gravar("db", null);
                    await abrir();
                    avisar("Catálogo original de volta.");
                  },
                )
              }
            >
              Voltar ao original
            </button>
          </Bloco>
        )}
      </>
    ),
  };
  return (
    <div id="painel">
      <aside>
        <Marca nome={db.config.nome} />
        <nav>
          {PAGS.map(([id, nome, Icone]) => (
            <button
              key={id}
              className={id === pag ? "on" : ""}
              aria-current={id === pag ? "page" : undefined}
              onClick={() => setPag(id)}
            >
              <Icone /> <span>{nome}</span>
            </button>
          ))}
        </nav>
        <button className="sair" onClick={sair}>
          <LogOut /> <span>Sair</span>
        </button>
        <p>
          Por <b>{db.config.dev}</b>
          <br />
          {db.config.cidade}
        </p>
      </aside>
      <main key={pag}>{paginas[pag]()}</main>
      {janela && <Dialogo j={janela} fechar={() => setJanela(null)} />}
      <div className={"aviso" + (nota ? " on" : "") + (nota?.mal ? " mal" : "")} role="status">
        {nota?.t}
      </div>
    </div>
  );
}
