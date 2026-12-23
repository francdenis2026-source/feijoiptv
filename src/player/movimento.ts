/* Interação com o ponteiro: cartões inclinam, a luz segue o mouse, a foto do destaque tem profundidade
   e cada toque solta uma onda. Tudo por variáveis de CSS, sem redesenhar a tela. */
const VIVOS = ".cartao, .heroi, .mural, .opcao, .aparelho, .teclado";

export function ligarMovimento() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let ultimo: HTMLElement | null = null;
  let quadro = 0;
  const soltar = (e: HTMLElement | null) => {
    e?.style.removeProperty("--px");
    e?.style.removeProperty("--py");
  };
  const mexer = (e: PointerEvent) => {
    if (!fino || e.pointerType === "touch") return;
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(() => {
      const alvo = (e.target as Element).closest?.<HTMLElement>(VIVOS) ?? null;
      if (alvo !== ultimo) soltar(ultimo);
      ultimo = alvo;
      if (!alvo) return;
      const r = alvo.getBoundingClientRect();
      alvo.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      alvo.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
  };
  const tocar = (e: PointerEvent) => {
    const b = (e.target as Element).closest?.<HTMLElement>(
      ".bt, .icone, .bola, .tocar, .tecla, .filtro, .aba, .linha, .opcao",
    );
    if (!b) return;
    const r = b.getBoundingClientRect();
    const o = document.createElement("span");
    const d = Math.max(r.width, r.height) * 2.2;
    o.className = "onda";
    o.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    o.addEventListener("animationend", () => o.remove());
    b.appendChild(o);
  };
  document.addEventListener("pointermove", mexer, { passive: true });
  document.addEventListener("pointerdown", tocar, { passive: true });
  return () => {
    cancelAnimationFrame(quadro);
    document.removeEventListener("pointermove", mexer);
    document.removeEventListener("pointerdown", tocar);
  };
}
