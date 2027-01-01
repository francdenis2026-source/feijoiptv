import { useEffect, useState } from "react";
import type { ErroBanco } from "../banco";
import { dataHora, duracao, modeloDe, Selo, type Acesso, type Mesa } from "./vivo";

/** Quem entrou, quando e por quanto tempo. Vem do banco/acessos.sql, 100 por vez. */
export function Historico({ m }: { m: Mesa }) {
  const [q, setQ] = useState("");
  const [lista, setLista] = useState<Acesso[] | null>(null);
  const [falta, setFalta] = useState("");
  const [mais, setMais] = useState(false);
  const { buscar } = m;

  useEffect(() => {
    let vale = true;
    const ler = () =>
      buscar<Acesso[]>("tv_acessos", { p_antes: null, p_busca: q })
        .then((novos) => {
          if (!vale) return;
          setFalta("");
          /* o que já foi aberto em "Ver mais antigos" continua na tela */
          setLista((l) => {
            const fim = novos.at(-1)?.id ?? 0;
            const antigos = (l ?? []).filter((x) => x.id < fim);
            if (!antigos.length) setMais(novos.length === 100);
            return [...novos, ...antigos];
          });
        })
        .catch((e: ErroBanco) => {
          if (!vale) return;
          setFalta(
            e.status === 404
              ? "O histórico ainda não está ligado. Rode o arquivo acessos.sql no SQL Editor do Supabase."
              : "O banco não respondeu. Tentando de novo em instantes.",
          );
        });
    setLista(null);
    const espera = setTimeout(ler, q ? 300 : 0);
    const i = setInterval(() => !document.hidden && void ler(), 30000);
    return () => {
      vale = false;
      clearTimeout(espera);
      clearInterval(i);
    };
  }, [buscar, q]);

  const antigos = async () => {
    const r = await buscar<Acesso[]>("tv_acessos", {
      p_antes: lista?.at(-1)?.id ?? null,
      p_busca: q,
    }).catch(() => null);
    if (!r) return m.avisar("O banco não respondeu. Tente de novo.", true);
    setMais(r.length === 100);
    setLista((l) => [...(l ?? []), ...r]);
  };

  return (
    <div className="quadro">
      <div className="peneira">
        <input
          type="search"
          aria-label="Buscar no histórico"
          placeholder="Buscar por nome, código ou aparelho"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="tabela contas historico">
        <table>
          <thead>
            <tr>
              <th>Quem</th>
              <th>Situação</th>
              <th>Entrou</th>
              <th>Saiu</th>
              <th>Tempo logado</th>
            </tr>
          </thead>
          <tbody>
            {lista?.map((x) => (
              <tr key={x.id}>
                <td className="canal">
                  <b>{x.nome || "Sem nome"}</b>
                  <small>
                    {modeloDe({ nome: x.modelo })}, {x.codigo}
                  </small>
                </td>
                <td>
                  <Selo t={x.logado ? "Logado" : "Saiu"} tom={x.logado ? "ok" : "neutro"} />
                </td>
                <td data-rotulo="Entrou">{dataHora(x.entrou)}</td>
                <td data-rotulo="Saiu">{x.logado ? "Ainda logado" : dataHora(x.visto)}</td>
                <td data-rotulo="Tempo logado">{duracao(x.entrou, x.visto)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lista?.length && (
          <p className="nada">
            {falta ||
              (!lista
                ? "Carregando o histórico."
                : q
                  ? "Ninguém com essa busca."
                  : "Aparece aqui quando alguém entrar.")}
          </p>
        )}
      </div>
      {mais && !!lista?.length && (
        <button className="b" onClick={antigos}>
          Ver mais antigos
        </button>
      )}
    </div>
  );
}
