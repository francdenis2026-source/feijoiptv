import {
  Ban,
  CalendarClock,
  CircleCheck,
  Copy,
  Download,
  KeyRound,
  Pencil,
  ShieldCheck,
  ShieldX,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { semAcento } from "../contexto";
import { prazo } from "../licenca";
import { nomePessoa } from "../nucleo";
import { PUBLICO } from "../sitio";
import { copiar, dia, plural, Selo, tempoDe, vencendo, type Conta, type Mesa } from "./vivo";

const SITUACAO: Record<Conta["situacao"], [string, string]> = {
  ativo: ["Ativa", "ok"],
  bloqueado: ["Bloqueada", "mal"],
  vencido: ["Vencida", "alerta"],
};
const VALIDADES: [string, string][] = [
  ["0", "Sem validade"],
  ["1", "1 dia (teste)"],
  ["7", "7 dias"],
  ["30", "30 dias"],
  ["90", "90 dias"],
  ["365", "1 ano"],
];
const Validade = ({ padrao }: { padrao: number | null }) => (
  <label>
    Validade, a partir da ativação
    <select name="dias" defaultValue={String(padrao ?? 0)}>
      {VALIDADES.map(([v, t]) => (
        <option key={v} value={v}>
          {t}
        </option>
      ))}
      {padrao && !VALIDADES.some((x) => x[0] === String(padrao)) && (
        <option value={padrao}>{padrao} dias</option>
      )}
    </select>
  </label>
);
const resta = (t: string) =>
  t === "Venceu" || t.startsWith("Menos") ? t : t === "1 dia" ? "Falta 1 dia" : `Faltam ${t}`;
const convite = (c: string) =>
  `Seu acesso ao FeijoFlix está pronto.\nEndereço: ${PUBLICO}\nPIN: ${c}`;

export function Contas({ m }: { m: Mesa }) {
  const { v } = m;
  const [q, setQ] = useState("");
  const [so, setSo] = useState("");
  const [conferir, setConferir] = useState("");
  const [marcados, setMarcados] = useState<string[]>([]);
  const t = semAcento(q.trim());
  const falta = (c: Conta) => prazo(c, Date.parse(v.agora));
  const lista = v.codigos.filter(
    (c) =>
      (!so ||
        (so === "livre"
          ? !c.usado && !c.dono
          : so === "acabando"
            ? vencendo(c, v.agora)
            : c.situacao === so)) &&
      (!t || semAcento(`${c.codigo} ${c.nome} ${c.nota}`).includes(t)),
  );
  const vivos = marcados.filter((x) => v.codigos.some((c) => c.codigo === x));
  const achado = v.codigos.find((c) => c.codigo === conferir);
  const cheio = !!achado && achado.limite > 0 && achado.aparelhos >= achado.limite;

  /** O aparelho logado, se houver; senão, o último que saiu. */
  const acesso = (c: Conta) => {
    const as = v.aparelhos.filter((a) => a.codigo === c.codigo);
    const a = as.find((x) => x.online) ?? as[0];
    if (!a) return <span className="fraco">Nunca entrou</span>;
    return a.online ? (
      <>
        <Selo t="Logado" tom="ok" /> {tempoDe(v, a)}
      </>
    ) : (
      <span className="fraco">{tempoDe(v, a)}</span>
    );
  };

  function mostrar(cs: string[]) {
    const texto = cs.join("\n");
    m.janela({
      titulo: cs.length === 1 ? "Código pronto" : `${cs.length} códigos prontos`,
      ok: "Concluir",
      so: true,
      corpo: (
        <>
          <div className={"gerados" + (cs.length === 1 ? " um" : "")}>
            {cs.map((c) => (
              <button
                type="button"
                key={c}
                title="Copiar convite"
                onClick={async () =>
                  m.avisar((await copiar(convite(c))) ? "Convite copiado." : "Não deu para copiar.")
                }
              >
                {c}
              </button>
            ))}
          </div>
          <div className="junto">
            <button
              type="button"
              className="b"
              onClick={async () =>
                m.avisar(
                  (await copiar(cs.length === 1 ? convite(texto) : texto))
                    ? "Copiado."
                    : "Não deu para copiar.",
                )
              }
            >
              <Copy /> {cs.length === 1 ? "Copiar convite" : "Copiar todos"}
            </button>
            <button
              type="button"
              className="b"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob(["codigo\n" + texto], { type: "text/csv" }));
                a.download = "codigos.csv";
                a.click();
              }}
            >
              <Download /> Baixar planilha
            </button>
          </div>
        </>
      ),
      ao: () => {},
    });
  }
  const gerar = () =>
    m.janela({
      titulo: "Gerar códigos",
      ok: "Gerar",
      corpo: (
        <div className="campos">
          <label>
            Para quem é
            <input
              name="nome"
              className="maiuscula"
              autoCapitalize="characters"
              placeholder="Maria da Silva"
              required
              autoFocus
              maxLength={70}
            />
          </label>
          <div className="duas">
            <label>
              Quantos códigos
              <input name="quantos" type="number" min={1} max={200} defaultValue={1} required />
            </label>
            <label>
              Aparelhos conectados ao mesmo tempo
              <input name="limite" type="number" min={0} max={999} defaultValue={1} required />
              <small>1: ao entrar em outro aparelho, o anterior sai. 0: sem limite.</small>
            </label>
            <Validade padrao={30} />
            <label>
              Escolher o número (opcional)
              <input
                name="codigo"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                placeholder="Sorteado"
              />
            </label>
          </div>
          <label>
            Anotação (opcional)
            <input name="nota" maxLength={300} placeholder="Telefone, valor combinado" />
          </label>
        </div>
      ),
      ao: async (f) => {
        const r = await m.acao<string[]>(
          "tv_codigos_criar",
          {
            p_quantos: f.get("codigo") ? 1 : Number(f.get("quantos")),
            p_nome: nomePessoa(String(f.get("nome"))),
            p_limite: Number(f.get("limite")),
            p_dias: Number(f.get("dias")) || null,
            p_nota: String(f.get("nota")),
            p_codigo: String(f.get("codigo")) || null,
          },
          (x) => (x.length === 1 ? "Código criado." : `${x.length} códigos criados.`),
        );
        if (!r) return false;
        setTimeout(() => mostrar(r), 60);
        return true;
      },
    });
  const editar = (c: Conta) =>
    m.janela({
      titulo: "Conta " + c.codigo,
      ok: "Salvar conta",
      corpo: (
        <div className="campos">
          <label>
            Para quem é
            <input
              name="nome"
              className="maiuscula"
              autoCapitalize="characters"
              defaultValue={c.nome}
              required
              autoFocus
              maxLength={80}
            />
          </label>
          {!c.dono && (
            <div className="duas">
              <label>
                Aparelhos conectados ao mesmo tempo
                <input
                  name="limite"
                  type="number"
                  min={0}
                  max={999}
                  defaultValue={c.limite}
                  required
                />
                <small>1: ao entrar em outro aparelho, o anterior sai. 0: sem limite.</small>
              </label>
              <Validade padrao={c.dias} />
            </div>
          )}
          <label>
            Anotação
            <input name="nota" defaultValue={c.nota} maxLength={300} />
          </label>
        </div>
      ),
      ao: async (f) => {
        const d: Record<string, unknown> = {
          nome: nomePessoa(String(f.get("nome"))),
          nota: f.get("nota"),
        };
        if (!c.dono) {
          d["limite"] = Number(f.get("limite"));
          if (Number(f.get("dias")) !== (c.dias ?? 0)) d["dias"] = Number(f.get("dias"));
        }
        return (
          (await m.acao("tv_codigo_editar", { p_codigo: c.codigo, p_d: d }, "Conta salva.")) !==
          undefined
        );
      },
    });
  const travar = (c: Conta) => {
    const vai = () =>
      m.acao(
        "tv_codigo_editar",
        { p_codigo: c.codigo, p_d: { ativo: !c.ativo } },
        c.ativo ? "Conta bloqueada." : "Conta liberada.",
      );
    if (!c.ativo) return void vai();
    m.confirmar(
      `Bloquear a conta de ${c.nome || c.codigo}?`,
      c.aparelhos
        ? `A imagem para em até 15 segundos em ${plural(c.aparelhos, "aparelho", "aparelhos")}. Você pode liberar depois.`
        : "O código deixa de funcionar até você liberar.",
      "Bloquear conta",
      vai,
    );
  };
  const renovar = (c: Conta) =>
    m.acao(
      "tv_codigo_editar",
      { p_codigo: c.codigo, p_d: { dias: c.dias ?? 30 } },
      `Renovada por ${plural(c.dias ?? 30, "dia", "dias")}.`,
    );
  const excluir = (cs: string[]) => {
    const n = v.aparelhos.filter((a) => cs.includes(a.codigo)).length;
    m.confirmar(
      cs.length === 1 ? `Excluir a conta ${cs[0]}?` : `Excluir ${cs.length} contas?`,
      (n
        ? `${plural(n, "aparelho sai", "aparelhos saem")} da plataforma em até 15 segundos. `
        : "Nenhum aparelho está usando. ") + "Não dá para desfazer.",
      "Excluir",
      () =>
        m
          .acao("tv_codigos_apagar", { p_codigos: cs }, "Conta excluída.")
          .then(() => setMarcados([])),
    );
  };

  return (
    <div className="quadro">
      <div className="duplo">
        <section className="bloco gerador">
          <div>
            <h2>Gerador</h2>
            <p>De 1 a 200 códigos por vez, com limite de aparelhos e validade.</p>
          </div>
          <button className="b pri" onClick={gerar}>
            <KeyRound /> Gerar códigos
          </button>
        </section>
        <section
          className={
            "bloco validador" +
            (conferir.length < 6 ? "" : achado && achado.situacao === "ativo" ? " sim" : " nao")
          }
        >
          <label>
            <h2>Validador</h2>
            <input
              aria-label="Código para conferir"
              inputMode="numeric"
              maxLength={6}
              value={conferir}
              onChange={(e) => setConferir(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
            />
          </label>
          <div role="status">
            {conferir.length < 6 ? (
              <p>Digite 6 números para saber se o código abre o player.</p>
            ) : !achado ? (
              <>
                <b>
                  <ShieldX /> Este código não existe
                </b>
                <p>O player vai recusar.</p>
              </>
            ) : (
              <>
                <b>
                  {achado.situacao === "ativo" ? <ShieldCheck /> : <ShieldX />}
                  {achado.situacao === "ativo"
                    ? cheio
                      ? "Válido e em uso"
                      : "Válido"
                    : "Conta " + SITUACAO[achado.situacao][0].toLowerCase()}
                </b>
                <p>
                  {achado.nome || "Sem nome"}. {plural(achado.aparelhos, "aparelho", "aparelhos")}
                  {achado.limite ? ` de ${achado.limite}` : ", sem limite"}.
                  {cheio ? " Quem entrar agora tira o aparelho mais antigo." : ""}
                  {achado.vence
                    ? ` ${resta(falta(achado)!.texto)}, ${achado.situacao === "vencido" ? "em" : "até"} ${dia(achado.vence)}.`
                    : ""}
                </p>
              </>
            )}
          </div>
        </section>
      </div>
      <div className="peneira">
        <input
          type="search"
          aria-label="Buscar contas"
          placeholder="Buscar por código, nome ou anotação"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select aria-label="Situação" value={so} onChange={(e) => setSo(e.target.value)}>
          <option value="">Todas as contas</option>
          <option value="ativo">Ativas</option>
          <option value="acabando">Vencem em 5 dias</option>
          <option value="livre">Ainda não usadas</option>
          <option value="vencido">Vencidas</option>
          <option value="bloqueado">Bloqueadas</option>
        </select>
        {vivos.length > 0 && (
          <>
            <button className="b per" onClick={() => excluir(vivos)}>
              <Trash2 /> Excluir {vivos.length}
            </button>
            <button className="ic" aria-label="Limpar seleção" onClick={() => setMarcados([])}>
              <X />
            </button>
          </>
        )}
      </div>
      <div className="tabela contas">
        <table>
          <thead>
            <tr>
              <th />
              <th>Código</th>
              <th>Para quem</th>
              <th>Acesso</th>
              <th>Aparelhos</th>
              <th>Validade</th>
              <th>Situação</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.codigo}>
                <td>
                  {!c.dono && (
                    <input
                      type="checkbox"
                      aria-label={"Selecionar " + c.codigo}
                      checked={vivos.includes(c.codigo)}
                      onChange={(e) =>
                        setMarcados(
                          e.target.checked
                            ? [...vivos, c.codigo]
                            : vivos.filter((x) => x !== c.codigo),
                        )
                      }
                    />
                  )}
                </td>
                <td className="cod">{c.codigo}</td>
                <td className="canal">
                  <b>{c.nome || "Sem nome"}</b>
                  {c.nota && <small title={c.nota}>{c.nota}</small>}
                </td>
                <td data-rotulo="Acesso">{acesso(c)}</td>
                <td data-rotulo="Aparelhos">
                  {c.limite ? `${c.aparelhos} de ${c.limite}` : `${c.aparelhos}, sem limite`}
                </td>
                <td data-rotulo="Validade">
                  {c.vence ? (
                    <span className={"falta" + (falta(c)?.acabando ? " pouco" : "")}>
                      <b>{resta(falta(c)!.texto)}</b>
                      <small>
                        {c.situacao === "vencido" ? "em" : "até"} {dia(c.vence)}
                      </small>
                    </span>
                  ) : c.dias ? (
                    plural(c.dias, "dia após ativar", "dias após ativar")
                  ) : (
                    "Sem validade"
                  )}
                </td>
                <td>
                  {c.dono ? (
                    <Selo t="Dono" tom="ok" />
                  ) : (
                    <Selo t={SITUACAO[c.situacao][0]} tom={SITUACAO[c.situacao][1]} />
                  )}
                </td>
                <td className="ac">
                  <button
                    className="ic"
                    title="Copiar convite"
                    aria-label={"Copiar convite de " + c.codigo}
                    onClick={async () =>
                      m.avisar(
                        (await copiar(convite(c.codigo)))
                          ? "Convite copiado. Cole no WhatsApp."
                          : "Não deu para copiar.",
                      )
                    }
                  >
                    <Copy />
                  </button>
                  <button
                    className="ic"
                    title="Editar"
                    aria-label={"Editar " + c.codigo}
                    onClick={() => editar(c)}
                  >
                    <Pencil />
                  </button>
                  {!c.dono && (
                    <>
                      {c.usado && c.dias && (
                        <button
                          className="ic"
                          title="Renovar"
                          aria-label={"Renovar " + c.codigo}
                          onClick={() => renovar(c)}
                        >
                          <CalendarClock />
                        </button>
                      )}
                      <button
                        className="ic"
                        title={c.ativo ? "Bloquear" : "Liberar"}
                        aria-label={(c.ativo ? "Bloquear " : "Liberar ") + c.codigo}
                        onClick={() => travar(c)}
                      >
                        {c.ativo ? <Ban /> : <CircleCheck />}
                      </button>
                      <button
                        className="ic per"
                        title="Excluir"
                        aria-label={"Excluir " + c.codigo}
                        onClick={() => excluir([c.codigo])}
                      >
                        <Trash2 />
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lista.length && <p className="nada">Nenhuma conta com esse filtro.</p>}
      </div>
    </div>
  );
}
