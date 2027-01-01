import {
  Activity,
  KeyRound,
  MonitorSmartphone,
  ShieldAlert,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { faz, modeloDe, nomeDe, Numero, plural, tempoDe, vencendo, type Mesa } from "./vivo";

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
  const ativas = v.codigos.filter((c) => c.situacao === "ativo").length;
  return (
    <div className="quadro">
      <div className="numeros">
        <Numero
          vivo
          t="Logados agora"
          n={online.length}
          sub={`de ${plural(v.aparelhos.length, "aparelho", "aparelhos")}`}
        />
        <Numero t="Contas ativas" n={ativas} sub={`de ${v.codigos.length}`} />
        <Numero
          t="Vencem em 5 dias"
          n={v.codigos.filter((c) => vencendo(c, v.agora)).length}
          sub={plural(
            v.codigos.filter((c) => c.situacao === "vencido").length,
            "conta já vencida",
            "contas já vencidas",
          )}
        />
        <Numero t="Tentativas recusadas" n={v.recusas} sub="nas últimas 24 horas" />
      </div>
      <div className="metades">
        <section className="bloco">
          <h2>Quem está logado</h2>
          <div className="lista-viva">
            {!online.length && (
              <p className="nada">Ninguém logado neste momento. A lista se atualiza sozinha.</p>
            )}
            {online.map((a) => (
              <button type="button" key={a.id} onClick={() => ir("aparelhos")}>
                <i className="ponto on" />
                <span>
                  <b>{nomeDe(a)}</b>
                  <small>{modeloDe(a)}</small>
                </span>
                <span className="dir">
                  {a.desde && <small>Logado há</small>}
                  <b>{tempoDe(v, a)}</b>
                </span>
              </button>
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
