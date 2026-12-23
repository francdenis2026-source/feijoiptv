import {
  Activity,
  KeyRound,
  MonitorSmartphone,
  ShieldAlert,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import {
  banda,
  Colunas,
  contaDe,
  dados,
  duracao,
  faz,
  nomeDe,
  nomeHora,
  Numero,
  plural,
  vendo,
  type Mesa,
} from "./vivo";

export const ICONE_EVENTO: Record<string, LucideIcon> = {
  ativacao: MonitorSmartphone,
  codigo: KeyRound,
  exclusao: Trash2,
  bloqueio: ShieldAlert,
  recusa: ShieldAlert,
};

export function Geral({ m, ir }: { m: Mesa; ir: (p: "aparelhos" | "seguranca") => void }) {
  const { v } = m;
  const online = v.aparelhos.filter((a) => a.online);
  const vendoAgora = online.filter(vendo);
  const total = vendoAgora.reduce((n, a) => n + a.kbps, 0);
  const hoje = v.aparelhos.reduce((n, a) => n + a.hoje, 0);
  const ativas = v.codigos.filter((c) => c.situacao === "ativo").length;
  const maior = Math.max(...v.canais.map((c) => c.segundos), 1);
  return (
    <div className="quadro">
      <div className="numeros">
        <Numero
          vivo
          t="Online agora"
          n={online.length}
          sub={`de ${plural(v.aparelhos.length, "aparelho", "aparelhos")}`}
        />
        <Numero t="Assistindo" n={vendoAgora.length} sub={banda(total) + " em uso"} />
        <Numero t="Contas ativas" n={ativas} sub={`de ${v.codigos.length}`} />
        <Numero t="Dados hoje" n={dados(hoje)} sub="baixados pelos aparelhos" />
        <Numero t="Tentativas recusadas" n={v.recusas} sub="nas últimas 24 horas" />
      </div>
      <div className="metades">
        <section className="bloco">
          <h2>Dados por hora</h2>
          <Colunas
            itens={v.horas}
            rotulo="Dados baixados em cada uma das últimas 24 horas"
            valor={(x) => x.bytes}
            nome={nomeHora}
            titulo={dados}
          />
        </section>
        <section className="bloco">
          <h2>No ar agora</h2>
          <div className="lista-viva">
            {!online.length && (
              <p className="nada">Ninguém conectado neste momento. A lista se atualiza sozinha.</p>
            )}
            {online.map((a) => (
              <button type="button" key={a.id} onClick={() => ir("aparelhos")}>
                <i className={"ponto" + (vendo(a) ? " on" : "")} />
                <span>
                  <b>{contaDe(v, a)?.nome || nomeDe(a)}</b>
                  <small>{nomeDe(a)}</small>
                </span>
                <span className="dir">
                  <b>{a.canal_nome ?? "No guia"}</b>
                  <small>
                    {vendo(a) && a.canal_desde
                      ? `${duracao(Math.max(0, Math.round((Date.parse(v.agora) - Date.parse(a.canal_desde)) / 1000)))}, ${banda(a.kbps)}`
                      : faz(a.visto, v.agora)}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className="bloco">
          <h2>Mais vistos em 7 dias</h2>
          <div className="rank">
            {!v.canais.length && <p className="nada">Aparece aqui quando alguém assistir.</p>}
            {v.canais.map((c) => (
              <div key={c.canal}>
                <span>
                  {c.nome} <b>{duracao(c.segundos)}</b>
                </span>
                <i style={{ width: `${(c.segundos / maior) * 100}%` }} />
              </div>
            ))}
          </div>
        </section>
        <section className="bloco">
          <h2>Últimos acontecimentos</h2>
          <div className="lista-viva">
            {!v.eventos.length && <p className="nada">Nada aconteceu ainda.</p>}
            {v.eventos.slice(0, 25).map((e) => {
              const Icone = ICONE_EVENTO[e.tipo] ?? Activity;
              return (
                <button type="button" key={e.id} onClick={() => ir("seguranca")}>
                  <Icone className={e.tipo === "recusa" || e.tipo === "bloqueio" ? "alerta" : ""} />
                  <span>
                    <b>{e.texto}</b>
                    <small>{e.codigo ? "Conta " + e.codigo : (e.aparelho ?? "")}</small>
                  </span>
                  <small className="dir">{faz(e.em, v.agora)}</small>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
