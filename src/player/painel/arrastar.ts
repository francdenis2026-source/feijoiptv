import { useCallback, useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";

type Ponto = { x: number; y: number };
const limitar = (v: number, inicio: number, fim: number) =>
  Math.round(Math.max(inicio, Math.min(fim, v)));

/** Move só a caixa, sem recriar o vídeo nem renderizar a tabela a cada movimento. */
export function useArrastar(grande: boolean) {
  const quadro = useRef<HTMLElement>(null);
  const posicao = useRef<Ponto | null>(null);
  const gesto = useRef<(Ponto & { id: number; inicio: Ponto }) | null>(null);
  const moveu = useRef(false);

  const posicionar = useCallback(
    (x: number, y: number) => {
      const el = quadro.current;
      if (!el || grande || document.fullscreenElement === el) return;
      const janela = window.visualViewport;
      const esquerda = janela?.offsetLeft ?? 0;
      const topo = janela?.offsetTop ?? 0;
      const largura = janela?.width ?? window.innerWidth;
      const altura = janela?.height ?? window.innerHeight;
      const px = limitar(x, esquerda, esquerda + largura - el.offsetWidth);
      const py = limitar(y, topo, topo + altura - el.offsetHeight);
      posicao.current = { x: px, y: py };
      el.setAttribute("data-posicionada", "");
      el.style.setProperty("--previa-x", px + "px");
      el.style.setProperty("--previa-y", py + "px");
    },
    [grande],
  );

  useLayoutEffect(() => {
    const el = quadro.current!;
    if (grande) return;
    const ajustar = () => {
      const p = posicao.current;
      if (p) posicionar(p.x, p.y);
    };
    ajustar();
    const tamanho = typeof ResizeObserver !== "undefined" ? new ResizeObserver(ajustar) : null;
    tamanho?.observe(el);
    const janela = window.visualViewport;
    document.addEventListener("fullscreenchange", ajustar);
    window.addEventListener("resize", ajustar);
    janela?.addEventListener("resize", ajustar);
    janela?.addEventListener("scroll", ajustar);
    return () => {
      tamanho?.disconnect();
      document.removeEventListener("fullscreenchange", ajustar);
      window.removeEventListener("resize", ajustar);
      janela?.removeEventListener("resize", ajustar);
      janela?.removeEventListener("scroll", ajustar);
      gesto.current = null;
      el.removeAttribute("data-arrastando");
    };
  }, [grande, posicionar]);

  function iniciar(e: PointerEvent<HTMLDivElement>) {
    if (grande || !e.isPrimary || e.button !== 0 || (e.target as Element).closest("button")) return;
    const el = quadro.current!;
    const { left, top } = el.getBoundingClientRect();
    gesto.current = { id: e.pointerId, x: left, y: top, inicio: { x: e.clientX, y: e.clientY } };
    moveu.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function mover(e: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.inicio.x;
    const dy = e.clientY - g.inicio.y;
    if (!moveu.current && Math.hypot(dx, dy) < 5) return;
    moveu.current = true;
    quadro.current!.setAttribute("data-arrastando", "");
    posicionar(g.x + dx, g.y + dy);
  }

  function soltar(e: PointerEvent<HTMLDivElement>) {
    if (gesto.current?.id !== e.pointerId) return;
    gesto.current = null;
    quadro.current?.removeAttribute("data-arrastando");
  }

  function teclado(e: KeyboardEvent<HTMLElement>) {
    const passos: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const passo = passos[e.key];
    if (grande || !passo) return;
    e.preventDefault();
    const { left, top } = quadro.current!.getBoundingClientRect();
    const n = e.shiftKey ? 64 : 16;
    posicionar(left + n * passo[0], top + n * passo[1]);
  }

  const arrastar = grande
    ? {}
    : {
        onPointerDown: iniciar,
        onPointerMove: mover,
        onPointerUp: soltar,
        onPointerCancel: soltar,
        onLostPointerCapture: soltar,
      };
  return { quadro, arrastar, teclado, moveu };
}
