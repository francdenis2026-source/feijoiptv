import { describe, expect, it } from "vitest";
import { prazo, tipoDaConta } from "./licenca";

const agora = Date.parse("2026-12-31T15:00:00Z");
const em = (d: number) => new Date(agora + d * 86_400_000).toISOString();

describe("licença", () => {
  it("dá nome ao tipo da conta", () => {
    expect(tipoDaConta({ vence: em(30), dias: 30 })).toBe("Mensal");
    expect(tipoDaConta({ vence: em(9), dias: 45 })).toBe("45 dias");
    expect(tipoDaConta({ vence: null, dono: true })).toBe("Administrador");
    expect(tipoDaConta({ vence: null, dias: null })).toBe("Sem validade");
    /* banco sem a função tv_conta: só se sabe a data */
    expect(tipoDaConta({ vence: em(3) })).toBe("Com prazo");
  });
  it("conta o tempo que falta", () => {
    expect(prazo({ vence: null }, agora)).toBeNull();
    expect(prazo({ vence: em(12), dias: 30 }, agora)).toMatchObject({
      texto: "12 dias",
      parte: 0.4,
      acabando: false,
    });
    expect(prazo({ vence: em(1) }, agora)).toMatchObject({ texto: "1 dia", acabando: true });
    expect(prazo({ vence: em(0.2) }, agora)?.texto).toMatch(/^Menos de 1 dia/);
    expect(prazo({ vence: em(-1), dias: 30 }, agora)).toMatchObject({ texto: "Venceu", parte: 0 });
  });
});
