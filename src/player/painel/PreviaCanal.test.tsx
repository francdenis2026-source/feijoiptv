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
