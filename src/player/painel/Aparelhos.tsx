import {
  Ban,
  CircleCheck,
  Gauge,
  LogOut,
  MessageSquare,
  Monitor,
  Pencil,
  Smartphone,
  Tablet,
  Trash2,
  Tv,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { semAcento } from "../contexto";
import { nomePessoa } from "../nucleo";
import {
  banda,
  contaDe,
  dados,
  dataHora,
  duracao,
  faz,
  modeloDe,
  nomeDe,
  plural,
  Selo,
  situacaoAparelho,
  type Aparelho,
  type Mesa,
} from "./vivo";

const ICONES: Record<string, LucideIcon> = { TV: Tv, Celular: Smartphone, Tablet };
const FILTROS: [string, string, (a: Aparelho, agora: number) => boolean][] = [
  ["todos", "Todos", () => true],
  ["online", "Online", (a) => a.online],
  ["saiu", "Deslogados", (a) => !!a.saiu],
  ["bloqueado", "Bloqueados", (a) => a.bloqueado],
  ["parado", "Parados há 30 dias", (a, t) => t - Date.parse(a.visto) > 30 * 864e5],
];

export function Aparelhos({ m }: { m: Mesa }) {
  const { v } = m;
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [aberto, setAberto] = useState<string | null>(null);
  const [marcados, setMarcados] = useState<string[]>([]);
  const agora = Date.parse(v.agora);
  const passa = FILTROS.find((f) => f[0] === filtro)![2];
  const t = semAcento(q.trim());
  const lista = v.aparelhos.filter(
    (a) =>
      passa(a, agora) &&
      (!t ||
        semAcento(
          `${nomeDe(a)} ${a.nome} ${contaDe(v, a)?.nome} ${a.codigo} ${a.ip} ${a.canal_nome} ${a.info.sistema}`,
        ).includes(t)),
  );
  const a = v.aparelhos.find((x) => x.id === aberto);
  const vivos = marcados.filter((id) => v.aparelhos.some((x) => x.id === id));

  const fazer = async (ids: string[], p_acao: string, ok: string, p_valor?: string) => {
    const r = await m.acao(
      "tv_aparelhos_acao",
      { p_ids: ids, p_acao, p_valor: p_valor ?? null },
      ok,
    );
    if (r !== undefined) setMarcados([]);
    return r !== undefined;
  };
  const excluir = (ids: string[]) =>
    m.confirmar(
      ids.length === 1 ? "Excluir este aparelho?" : `Excluir ${ids.length} aparelhos?`,
      "Some da lista junto com o apelido e o bloqueio. Para só pedir o código de novo, use Deslogar.",
      "Excluir",
      () => fazer(ids, "remover", "Aparelho excluído.").then(() => setAberto(null)),
    );
  /* sem o banco/um-aparelho.sql, a saída é por exclusão: bloqueados ficam de fora para não se soltarem */
  const guarda = v.aparelhos.some((x) => x.saiu !== undefined);
  const logados = v.aparelhos.filter((x) => !x.saiu && (guarda || !x.bloqueado));
  const deslogar = (ids: string[]) => {
    const alvo = logados.filter((x) => ids.includes(x.id)).map((x) => x.id);
    if (!alvo.length)
      return m.avisar(
        guarda ? "Esses aparelhos já estão deslogados." : "Aparelho bloqueado já está sem acesso.",
        true,
      );
    const todos = alvo.length > 1 && alvo.length === logados.length;
    const um = alvo.length === 1;
    m.confirmar(
      todos
        ? `Deslogar todos os ${alvo.length} aparelhos?`
        : um
          ? `Deslogar ${nomeDe(logados.find((x) => x.id === alvo[0])!)}?`
          : `Deslogar ${alvo.length} aparelhos?`,
      `${um ? "A imagem para" : "A imagem para em todos eles"} em até 15 segundos e o player pede o código de novo. O mesmo código continua valendo. ` +
        (guarda
          ? "O histórico de uso fica guardado."
          : "Até entrar de novo, sai desta lista, e o histórico recomeça do zero."),
      todos ? "Deslogar todos" : "Deslogar",
      () =>
        fazer(
          alvo,
          guarda ? "sair" : "remover",
          um ? "Aparelho deslogado." : `${alvo.length} aparelhos deslogados.`,
        ),
    );
  };
  const bloquear = (ids: string[]) =>
    m.confirmar(
      ids.length === 1 ? "Bloquear este aparelho?" : `Bloquear ${ids.length} aparelhos?`,
      "A imagem para em até 15 segundos e nenhum código abre o player nele até você liberar.",
      "Bloquear",
      () => fazer(ids, "bloquear", "Aparelho bloqueado."),
    );
  const escrever = (ids: string[]) =>
    m.janela({
      titulo: "Enviar mensagem",
      ok: "Enviar mensagem",
      corpo: (
        <label>
          Texto que aparece na tela do aparelho
          <textarea
            name="texto"
            maxLength={200}
            required
            autoFocus
            placeholder="Seu acesso vence amanhã."
          />
        </label>
      ),
      ao: (f) => fazer(ids, "recado", "Mensagem a caminho.", String(f.get("texto"))),
    });

  return (
    <div className="quadro">
      <div className="peneira">
        <input
          type="search"
          aria-label="Buscar aparelhos"
          placeholder="Buscar por nome, código, IP ou canal"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="escolha" role="group" aria-label="Situação">
          {FILTROS.map(([id, nome, f]) => (
            <button
              type="button"
              key={id}
              aria-pressed={id === filtro}
              onClick={() => setFiltro(id)}
            >
              {nome} <b>{v.aparelhos.filter((x) => f(x, agora)).length}</b>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="b sair-todos"
          disabled={!logados.length}
          onClick={() => deslogar(logados.map((x) => x.id))}
        >
          <LogOut /> Deslogar todos
        </button>
      </div>
      {vivos.length > 0 && (
        <div className="lote">
          <b>{plural(vivos.length, "selecionado", "selecionados")}</b>
          <button className="b" onClick={() => escrever(vivos)}>
            <MessageSquare /> Mensagem
          </button>
          <button className="b" onClick={() => deslogar(vivos)}>
            <LogOut /> Deslogar
          </button>
          <button className="b" onClick={() => bloquear(vivos)}>
            <Ban /> Bloquear
          </button>
          <button className="b" onClick={() => fazer(vivos, "liberar", "Aparelhos liberados.")}>
            <CircleCheck /> Liberar
          </button>
          <button className="b per" onClick={() => excluir(vivos)}>
            <Trash2 /> Excluir
          </button>
          <button className="ic" aria-label="Limpar seleção" onClick={() => setMarcados([])}>
            <X />
          </button>
        </div>
      )}
      <div className="com-ficha">
        <div className="tabela">
          <table>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Selecionar todos"
                    checked={lista.length > 0 && lista.every((x) => vivos.includes(x.id))}
                    onChange={(e) => setMarcados(e.target.checked ? lista.map((x) => x.id) : [])}
                  />
                </th>
                <th>Aparelho</th>
                <th>Situação</th>
                <th>Canal</th>
                <th className="num">Banda</th>
                <th className="num">Hoje</th>
                <th>Visto</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((x) => {
                const Icone = ICONES[x.info.tipo ?? ""] ?? Monitor;
                const [s, tom] = situacaoAparelho(x);
                return (
                  <tr
                    key={x.id}
                    className={"toca" + (x.id === aberto ? " sel" : "")}
                    onClick={() => setAberto(x.id === aberto ? null : x.id)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={"Selecionar " + nomeDe(x)}
                        checked={vivos.includes(x.id)}
                        onChange={(e) =>
                          setMarcados(
                            e.target.checked ? [...vivos, x.id] : vivos.filter((i) => i !== x.id),
                          )
                        }
                      />
                    </td>
                    <td className="canal">
                      <button type="button" className="com-icone">
                        <Icone />
                        <span>
                          <b>{nomeDe(x)}</b>
                          <small>
                            {modeloDe(x)}, {x.codigo}
                          </small>
                        </span>
                      </button>
                    </td>
                    <td>
                      <Selo t={s} tom={tom} />
                    </td>
                    <td>{x.canal_nome ?? <span className="fraco">Nenhum</span>}</td>
                    <td className="num">{x.online && x.kbps ? banda(x.kbps) : "0"}</td>
                    <td className="num">{dados(x.hoje)}</td>
                    <td>{faz(x.visto, v.agora)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!lista.length && (
            <p className="nada">
              {v.aparelhos.length
                ? "Nenhum aparelho com esse filtro."
                : "Quando alguém digitar um código no player, o aparelho aparece aqui na hora."}
            </p>
          )}
        </div>
        {a && (
          <aside className="ficha-ap" key={a.id}>
            <header>
              <div>
                <h2>{nomeDe(a)}</h2>
                <Selo t={situacaoAparelho(a)[0]} tom={situacaoAparelho(a)[1]} />
              </div>
              <button className="ic" aria-label="Fechar detalhes" onClick={() => setAberto(null)}>
                <X />
              </button>
            </header>
            <dl>
              {(
                [
                  ["Aparelho", modeloDe(a)],
                  ["Conta", `${contaDe(v, a)?.nome || "Sem nome"} (${a.codigo})`],
                  [
                    "Vendo",
                    a.canal_nome
                      ? `${a.canal_nome}${a.altura ? ` em ${a.altura}p` : ""}`
                      : "Nada agora",
                  ],
                  ["Banda", a.online ? banda(a.kbps) : "0"],
                  ["30 dias", dados(a.mes)],
                  ["Total", `${dados(a.bytes)} em ${duracao(a.segundos)}`],
                  ["Travadas", String(a.travadas)],
                  ["Sistema", [a.info.sistema, a.info.navegador].filter(Boolean).join(", ")],
                  ["Tela", a.info.tela],
                  ["Internet", a.info.rede],
                  ["IP", a.ip + (a.pais ? ` (${a.pais})` : "")],
                  ["Identificação", a.id.slice(-12).toUpperCase()],
                  ["Ativado", dataHora(a.criado)],
                  ["Visto", dataHora(a.visto)],
                ] as [string, string | undefined][]
              )
                .filter((l) => l[1])
                .map(([k, x]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{x}</dd>
                  </div>
                ))}
            </dl>
            <footer>
              <button className="b" onClick={() => escrever([a.id])}>
                <MessageSquare /> Mensagem
              </button>
              <button
                className="b"
                onClick={() =>
                  m.janela({
                    titulo: "Nome de quem usa",
                    ok: "Salvar",
                    corpo: (
                      <label>
                        Nome
                        <input
                          name="nome"
                          className="maiuscula"
                          autoCapitalize="characters"
                          defaultValue={a.apelido}
                          placeholder={nomeDe(a)}
                          maxLength={60}
                          autoFocus
                        />
                      </label>
                    ),
                    ao: (f) =>
                      fazer([a.id], "renomear", "Nome salvo.", nomePessoa(String(f.get("nome")))),
                  })
                }
              >
                <Pencil /> Renomear
              </button>
              <button
                className={"b" + (a.economia ? " ligado" : "")}
                aria-pressed={a.economia}
                onClick={() =>
                  a.economia
                    ? fazer([a.id], "normal", "Banda liberada.")
                    : fazer([a.id], "economia", "Banda limitada: imagem em até 480p.")
                }
              >
                <Gauge /> {a.economia ? "Liberar banda" : "Limitar banda"}
              </button>
              {a.bloqueado ? (
                <button
                  className="b"
                  onClick={() => fazer([a.id], "liberar", "Aparelho liberado.")}
                >
                  <CircleCheck /> Liberar
                </button>
              ) : (
                <button className="b" onClick={() => bloquear([a.id])}>
                  <Ban /> Bloquear
                </button>
              )}
              {!a.saiu && (
                <button className="b" onClick={() => deslogar([a.id])}>
                  <LogOut /> Deslogar
                </button>
              )}
              <button className="b per" onClick={() => excluir([a.id])}>
                <Trash2 /> Excluir
              </button>
            </footer>
          </aside>
        )}
      </div>
    </div>
  );
}
