/* O que falta no navegador das TVs Samsung de 2019 a 2022 (Chrome 63 a 85). */
import "core-js/stable";
import "abortcontroller-polyfill/dist/abortcontroller-polyfill-only";
import ResizeObserverReserva from "resize-observer-polyfill";

window.ResizeObserver ??= ResizeObserverReserva;

Element.prototype.replaceChildren ??= function (this: Element, ...n: (Node | string)[]) {
  while (this.lastChild) this.removeChild(this.lastChild);
  this.append(...n);
};

if (!("ListFormat" in Intl))
  Object.assign(Intl, {
    ListFormat: class {
      format(l: string[]) {
        return l.length < 2 ? (l[0] ?? "") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1];
      }
    },
  });

/* Antes do Chrome 64 o foco sempre rola a tela, e a página inteira saía do lugar. */
let sabeNaoRolar = false;
document.createElement("i").focus({
  get preventScroll() {
    return (sabeNaoRolar = true);
  },
});
if (!sabeNaoRolar) {
  const original = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (this: HTMLElement, o?: FocusOptions) {
    const pais: [Element, number, number][] = [];
    if (o?.preventScroll)
      for (let p = this.parentElement; p; p = p.parentElement)
        pais.push([p, p.scrollLeft, p.scrollTop]);
    original.call(this);
    for (const [p, x, y] of pais) {
      if (p.scrollLeft !== x) p.scrollLeft = x;
      if (p.scrollTop !== y) p.scrollTop = y;
    }
  };
}

/* Sem aspect-ratio (antes do Chrome 88), as telas de vídeo ganham a medida aqui. As capas, no CSS. */
if (!CSS.supports("aspect-ratio", "1")) {
  const PELA_ALTURA = ".heroi .previa, .marca-canal, .v-televisor .previa, .mt .mv";
  const PELA_LARGURA = ".ao-lado .previa, .miniatura";
  const medir = () => {
    document.querySelectorAll<HTMLElement>(PELA_ALTURA).forEach((e) => {
      const w = Math.round((e.offsetHeight * 16) / 9) + "px";
      if (e.style.width !== w) e.style.width = w;
    });
    document.querySelectorAll<HTMLElement>(PELA_LARGURA).forEach((e) => {
      const h = Math.round((e.offsetWidth * 9) / 16) + "px";
      if (e.style.height !== h) e.style.height = h;
    });
  };
  /* as capas de uma grade têm todas a mesma largura: basta medir a primeira */
  const medirCapas = () =>
    document.querySelectorAll<HTMLElement>(".grade, .fila").forEach((g) => {
      const capa = g.querySelector<HTMLElement>(".capa");
      if (!capa) return;
      const alta = !!capa.closest(".cartazes");
      const h = Math.round(capa.offsetWidth * (alta ? 4 / 3 : 9 / 16)) + "px";
      if (g.style.getPropertyValue("--capa") !== h) g.style.setProperty("--capa", h);
    });
  document.documentElement.classList.add("sem-proporcao");
  let marcado = false;
  const marcar = () => {
    if (marcado) return;
    marcado = true;
    Promise.resolve().then(() => {
      marcado = false;
      medir();
      medirCapas();
    });
  };
  new MutationObserver(marcar).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "data-formato"],
  });
  window.addEventListener("resize", marcar);
}
