/* Tipo da conta e prazo, como o painel cadastrou (painel/Contas.tsx). */
export interface Licenca {
  /** Data de vencimento; vazia quando a conta não vence. */
  vence: string | null;
  /** Duração contratada. Só vem com banco/conta.sql instalado. */
  dias?: number | null;
  dono?: boolean;
  /** Aparelhos ao mesmo tempo; 0 = sem limite. */
  limite?: number;
}
const DIA = 86_400_000;
const TIPOS: Record<number, string> = {
  1: "Teste de 1 dia",
  7: "Semanal",
  30: "Mensal",
  90: "Trimestral",
  365: "Anual",
};

export function tipoDaConta(l: Licenca) {
  if (l.dono) return "Administrador";
  if (l.dias) return TIPOS[l.dias] ?? `${l.dias} dias`;
  return l.vence ? "Com prazo" : "Sem validade";
}

/** Uma linha para o menu da conta. */
export function resumoDaConta(l: Licenca) {
  const p = prazo(l);
  if (!p) return l.dono ? "Administrador" : "Conta sem validade";
  return `${tipoDaConta(l)}, ${p.texto === "Venceu" ? "vencida" : `restam ${p.texto.toLowerCase()}`}`
    .replace("restam 1 dia", "resta 1 dia")
    .replace("restam menos", "menos");
}

export function prazo(l: Licenca, agora = Date.now()) {
  if (!l.vence) return null;
  const fim = new Date(l.vence);
  const falta = fim.getTime() - agora;
  const restam = Math.max(0, Math.ceil(falta / DIA));
  const data = fim.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  const hora = fim.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return {
    data,
    texto:
      falta <= 0
        ? "Venceu"
        : falta < DIA
          ? `Menos de 1 dia, até ${hora}`
          : restam === 1
            ? "1 dia"
            : `${restam} dias`,
    /** Para o botão da conta, onde cabe pouco. */
    curto: falta <= 0 ? "0d" : falta < DIA ? "<1d" : `${restam}d`,
    /** De 0 a 1; sem a duração contratada, não há como medir. */
    parte: l.dias ? Math.min(1, Math.max(0, falta / (l.dias * DIA))) : null,
    acabando: falta < 5 * DIA,
  };
}
