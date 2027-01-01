import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Motor } from "../motor";
import type { Canal } from "../tipos";
import { AcoesPrevia, PreviaCanal } from "./PreviaCanal";

vi.mock("../motor", () => ({
  Motor: {
    iniciar: vi.fn(),
    area: vi.fn(),
    tocar: vi.fn(),
    parar: vi.fn(),
    atual: null,
  },
  useMotor: () => ({ estado: "tocando", mudo: false, volume: 1, altura: 720 }),
  useRecado: () => "",
}));

let raiz: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  raiz = createRoot(document.body.appendChild(document.createElement("div")));
});
afterEach(() => {
  act(() => raiz.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});
const renderizar = (no: ReactNode) => act(() => raiz.render(no));
const clicar = (titulo: string) =>
  act(() => document.querySelector<HTMLButtonElement>('button[title="' + titulo + '"]')!.click());

const canal: Canal = {
  id: "tv-teste",
  numero: 1,
  nome: "Canal teste",
  cat: "abertas",
  regiao: "BR",
  tipo: "tv",
  url: "https://example.org/teste.m3u8",
};

it("abre o sinal no modo escolhido e não tenta reproduzir atalhos", () => {
  const abrir = vi.fn();
  renderizar(<AcoesPrevia canal={canal} abrir={abrir} />);
  clicar("Reproduzir em miniatura");
  clicar("Reproduzir em tela cheia");
  expect(abrir.mock.calls).toEqual([
    [canal, false],
    [canal, true],
  ]);
  renderizar(<AcoesPrevia canal={{ ...canal, tipo: "site" }} abrir={abrir} />);
  expect(document.querySelector("button")).toBeNull();
});

it("preserva a reprodução ao ampliar e encerra o sinal ao fechar", () => {
  const props = { canal, mudar: vi.fn(), fechar: vi.fn() };
  renderizar(<PreviaCanal {...props} grande={false} />);
  clicar("Tela cheia do vídeo");
  expect(props.mudar).toHaveBeenCalledWith(true);
  renderizar(<PreviaCanal {...props} grande />);
  expect(Motor.tocar).toHaveBeenCalledTimes(1);
  expect(Motor.parar).not.toHaveBeenCalled();
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  });
  expect(props.mudar).toHaveBeenLastCalledWith(false);
  renderizar(<PreviaCanal {...props} grande={false} />);
  clicar("Fechar reprodução");
  expect(props.fechar).toHaveBeenCalledTimes(1);
  renderizar(null);
  expect(Motor.parar).toHaveBeenCalledTimes(1);
});

it("arrasta a miniatura, respeita as bordas e mantém a posição ao voltar da tela cheia", () => {
  const props = { canal, mudar: vi.fn(), fechar: vi.fn() };
  renderizar(<PreviaCanal {...props} grande={false} />);
  const janela = document.querySelector<HTMLElement>(".previa-admin")!;
  const topo = janela.querySelector<HTMLElement>(".previa-topo")!;
  Object.defineProperties(janela, {
    offsetWidth: { value: 320 },
    offsetHeight: { value: 260 },
  });
  const apontar = (tipo: string, x: number, y: number, alvo: Element = topo) =>
    act(() => {
      const e = new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: y });
      Object.assign(e, { pointerId: 1, isPrimary: true, pointerType: "touch" });
      alvo.dispatchEvent(e);
    });
  const x = () => janela.style.getPropertyValue("--previa-x");
  const y = () => janela.style.getPropertyValue("--previa-y");

  apontar("pointerdown", 60, 10, topo.querySelector("button")!);
  apontar("pointermove", 150, 100);
  expect(x()).toBe("");
  apontar("pointerdown", 60, 10);
  apontar("pointermove", 62, 12);
  expect(x()).toBe("");
  apontar("pointermove", 150, 100);
  expect([x(), y()]).toEqual(["90px", "90px"]);
  apontar("pointermove", -1, 2000);
  expect([x(), y()]).toEqual(["0px", window.innerHeight - 260 + "px"]);
  apontar("pointercancel", 0, 0);
  apontar("pointermove", 110, 50);
  expect(x()).toBe("0px");
  renderizar(<PreviaCanal {...props} grande />);
  renderizar(<PreviaCanal {...props} grande={false} />);
  expect([x(), y()]).toEqual(["0px", window.innerHeight - 260 + "px"]);
  expect(Motor.tocar).toHaveBeenCalledTimes(1);
});
