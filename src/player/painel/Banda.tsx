import { Gauge } from "lucide-react";
import { useState } from "react";
import {
  banda,
  Colunas,
  contaDe,
  dados,
  duracao,
  nomeDe,
  nomeDia,
  nomeHora,
  Numero,
  vendo,
  type Mesa,
} from "./vivo";

export function Banda({ m }: { m: Mesa }) {
  const { v } = m;
  const [mes, setMes] = useState(false);
  const itens = mes ? v.dias : v.horas;
  const bytes = itens.reduce((n, x) => n + x.bytes, 0);
  const segundos = itens.reduce((n, x) => n + x.segundos, 0);
  const travadas = itens.reduce((n, x) => n + x.travadas, 0);
  const agora = v.aparelhos.filter(vendo).reduce((n, a) => n + a.kbps, 0);
  const lista = [...v.aparelhos].sort((a, b) => b.mes - a.mes).filter((a) => a.mes > 0);
  const maior = lista[0]?.mes ?? 1;
  return (
    <div className="quadro">
      <div className="peneira">
        <div className="escolha" role="group" aria-label="Período">
          <button type="button" aria-pressed={!mes} onClick={() => setMes(false)}>
            24 horas
          </button>
          <button type="button" aria-pressed={mes} onClick={() => setMes(true)}>
            30 dias
          </button>
        </div>
      </div>
      <div className="numeros">
        <Numero vivo t="Em uso agora" n={banda(agora)} sub="soma de quem está vendo" />
        <Numero t="Dados no período" n={dados(bytes)} sub={duracao(segundos) + " de uso"} />
        <Numero
          t="Média por aparelho"
          n={segundos ? banda(Math.round((bytes * 8) / 1000 / segundos)) : "0"}
          sub="enquanto assiste"
        />
        <Numero
          t="Travadas"
          n={travadas}
          sub={
            segundos > 3600
              ? `${(travadas / (segundos / 3600)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} por hora`
              : "no período"
          }
        />
      </div>
      <div className="metades uma">
        <section className="bloco">
          <h2>{mes ? "Dados por dia" : "Dados por hora"}</h2>
          <Colunas
            itens={itens}
            rotulo={mes ? "Dados baixados por dia" : "Dados baixados por hora"}
            valor={(x) => x.bytes}
            nome={mes ? nomeDia : nomeHora}
            titulo={dados}
          />
        </section>
        <section className="bloco">
          <h2>Quem mais consome em 30 dias</h2>
          <div className="rank acoes">
            {!lista.length && <p className="nada">Aparece aqui quando alguém assistir.</p>}
            {lista.slice(0, 40).map((a) => (
              <div key={a.id}>
                <span>
                  {contaDe(v, a)?.nome || nomeDe(a)} <b>{dados(a.mes)}</b>
                </span>
                <i style={{ width: `${(a.mes / maior) * 100}%` }} />
                <button
                  className={"b" + (a.economia ? " ligado" : "")}
                  aria-pressed={a.economia}
                  onClick={() =>
                    m.acao(
                      "tv_aparelhos_acao",
                      { p_ids: [a.id], p_acao: a.economia ? "normal" : "economia", p_valor: null },
                      a.economia ? "Banda liberada." : "Banda limitada: imagem em até 480p.",
                    )
                  }
                >
                  <Gauge /> {a.economia ? "Liberar" : "Limitar"}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
      <p className="fraco rodape-p">
        Medido em cada aparelho. O vídeo sai direto das emissoras e não gasta a sua hospedagem.
      </p>
    </div>
  );
}
