import { Activity, Trash2 } from "lucide-react";
import { useState } from "react";
import { trocarSenha } from "../banco";
import { ICONE_EVENTO } from "./Geral";
import { dados, dataHora, type Mesa } from "./vivo";

const TIPOS: [string, string][] = [
  ["", "Tudo"],
  ["ativacao", "Ativações"],
  ["recusa", "Recusas"],
  ["bloqueio", "Bloqueios"],
  ["exclusao", "Exclusões"],
];

export function Seguranca({ m }: { m: Mesa }) {
  const [tipo, setTipo] = useState("");
  const lista = m.v.eventos.filter((e) => !tipo || e.tipo === tipo);
  const apagar = () =>
    m.confirmar(
      tipo
        ? `Apagar os registros de ${TIPOS.find((t) => t[0] === tipo)![1].toLowerCase()}?`
        : "Apagar todos os registros?",
      "Some só esta lista. Contas, aparelhos e o Histórico de acessos continuam. Não dá para desfazer.",
      "Apagar registros",
      () => m.acao("tv_registros_apagar", { p_tipo: tipo }, "Registros apagados."),
    );
  const senha = () =>
    m.janela({
      titulo: "Trocar a senha do painel",
      ok: "Trocar senha",
      corpo: (
        <div className="campos">
          <label>
            Senha nova (10 caracteres ou mais)
            <input
              name="a"
              type="password"
              minLength={10}
              autoComplete="new-password"
              required
              autoFocus
            />
          </label>
          <label>
            Repita a senha
            <input name="b" type="password" minLength={10} autoComplete="new-password" required />
          </label>
        </div>
      ),
      ao: async (f) => {
        if (f.get("a") !== f.get("b")) {
          m.avisar("As duas senhas estão diferentes.", true);
          return false;
        }
        try {
          await trocarSenha(String(f.get("a")));
          m.avisar("Senha trocada.");
          return true;
        } catch (e) {
          m.avisar((e as Error).message, true);
          return false;
        }
      },
    });
  const dono = () =>
    m.janela({
      titulo: "Trocar o código do dono",
      ok: "Trocar código",
      corpo: (
        <label>
          Novo código de 6 números
          <input name="novo" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoFocus />
        </label>
      ),
      ao: async (f) =>
        (await m.acao("tv_dono_trocar", { p_novo: f.get("novo") }, "Código do dono trocado.")) !==
        undefined,
    });
  return (
    <>
      <div className="peneira">
        <div className="escolha" role="group" aria-label="Tipo de registro">
          {TIPOS.map(([id, nome]) => (
            <button type="button" key={id} aria-pressed={id === tipo} onClick={() => setTipo(id)}>
              {nome}
            </button>
          ))}
        </div>
        <button className="b per" disabled={!lista.length} onClick={apagar}>
          <Trash2 /> Apagar registros
        </button>
        <button className="b" onClick={senha}>
          Trocar senha
        </button>
        <button className="b" onClick={dono}>
          Trocar código do dono
        </button>
      </div>
      <p className="fraco nota-registros">
        Cada registro se apaga sozinho depois de 24 horas. Banco: {dados(m.v.banco)} de 500 MB no
        plano grátis.
      </p>
      <div className="tabela">
        <table>
          <thead>
            <tr>
              <th>Quando</th>
              <th>O que aconteceu</th>
              <th>Conta</th>
              <th>Aparelho</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((e) => {
              const Icone = ICONE_EVENTO[e.tipo] ?? Activity;
              return (
                <tr key={e.id}>
                  <td>{dataHora(e.em)}</td>
                  <td>
                    <span className="com-icone">
                      <Icone className={/recusa|bloqueio/.test(e.tipo) ? "alerta" : ""} /> {e.texto}
                    </span>
                  </td>
                  <td>{e.codigo}</td>
                  <td className="fraco">{e.aparelho}</td>
                  <td>{e.ip}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!lista.length && <p className="nada">Nenhum registro desse tipo.</p>}
      </div>
    </>
  );
}
