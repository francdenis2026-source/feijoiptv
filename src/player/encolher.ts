/* Telefone e tablet em pé: o vídeo encolhe para a lista de canais ocupar a tela.
   Arrastar o vídeo para cima ou para baixo, fazer pinça em qualquer lugar ou tocar no puxador. */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { emPe } from "./tela-cheia";

/* fica como a pessoa deixou ao trocar de tela ou de canal; ao parar o vídeo, volta ao normal */
let lembrado = false;
const CLASSE = "encolhida";
const entre = (n: number) => Math.min(1, Math.max(0, n));

/** O vídeo mora atrás do guia: quem muda o lugar dele avisa (App.tsx escuta). */
const reposicionar = () => document.dispatchEvent(new Event("previa-mudou"));

function medir(heroi: HTMLElement, previa: HTMLElement) {
  const tinha = heroi.classList.contains(CLASSE);
  const ler = (sim: boolean) => {
    heroi.classList.toggle(CLASSE, sim);
    return { alto: heroi.offsetHeight, largo: previa.offsetWidth };
  };
  const aberto = ler(false);
  const fechado = ler(true);
  heroi.classList.toggle(CLASSE, tinha);
  return { aberto, fechado };
}

export function useEncolher(heroi: RefObject<HTMLElement | null>, tocando: boolean) {
  const [encolhida, setEncolhida] = useState(lembrado);
  const mudarRef = useRef<(sim: boolean) => void>(() => {});
  useEffect(() => {
    if (!tocando) {
      lembrado = false;
      setEncolhida(false);
      return;
    }
    const h = heroi.current;
    const area = h?.closest<HTMLElement>(".quadro");
    if (!h || !area) return;
    const previa = () => h.querySelector<HTMLElement>("#previa");
    let m: ReturnType<typeof medir> | null = null;
    let e = 0; // 0 aberto, 1 encolhido
    let quadro = 0;

    const pintar = () => {
      const p = previa();
      if (!m || !p) return;
      const meio = (a: number, b: number) => a + (b - a) * e;
      h.classList.remove(CLASSE);
      h.classList.add("puxando");
      h.style.height = meio(m.aberto.alto, m.fechado.alto) + "px";
      p.style.width = meio(m.aberto.largo, m.fechado.largo) + "px";
      h.style.setProperty("--some", String(entre(1 - e * 2.2)));
      reposicionar();
    };
    const comecar = () => {
      cancelAnimationFrame(quadro);
      if (m) return; // pegou no meio da animação: segue de onde está
      const p = previa();
      if (!p) return;
      m = medir(h, p);
      e = h.classList.contains(CLASSE) ? 1 : 0;
    };
    const assentar = (sim: boolean) => {
      lembrado = sim;
      flushSync(() => setEncolhida(sim));
      h.classList.remove("puxando");
      h.classList.toggle(CLASSE, sim);
      h.style.removeProperty("height");
      h.style.removeProperty("--some");
      previa()?.style.removeProperty("width");
      m = null;
      reposicionar();
    };
    const levar = (sim: boolean) => {
      const de = e;
      const para = sim ? 1 : 0;
      const t0 = performance.now();
      const dura = document.querySelector("#tv.calmo") ? 1 : 80 + 180 * Math.abs(para - de);
      const passo = (t: number) => {
        const k = entre((t - t0) / dura);
        e = de + (para - de) * (1 - (1 - k) ** 3);
        if (k === 1) return assentar(sim);
        pintar();
        quadro = requestAnimationFrame(passo);
      };
      quadro = requestAnimationFrame(passo);
    };
    mudarRef.current = (sim) => {
      if (!emPe()) return;
      comecar();
      if (m) levar(sim);
    };

    let modo: "" | "espera" | "arrasto" | "pinca" = "";
    let x0 = 0;
    let y0 = 0;
    let d0 = 0;
    let e0 = 0;
    let ultimo = { e: 0, t: 0 };
    let ritmo = 0;
    const vao = (t: TouchList) =>
      Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY);
    const pegar = () => {
      comecar();
      e0 = e;
      ritmo = 0;
      ultimo = { e, t: performance.now() };
    };
    const inicio = (ev: TouchEvent) => {
      if (!emPe() || !previa()) return;
      const t = ev.touches;
      if (t.length === 2) {
        modo = "pinca";
        d0 = Math.max(40, vao(t));
        pegar();
      } else if (t.length === 1 && h.contains(ev.target as Node)) {
        modo = "espera";
        x0 = t[0]!.clientX;
        y0 = t[0]!.clientY;
      } else modo = "";
    };
    const andar = (ev: TouchEvent) => {
      const t = ev.touches;
      if (modo === "espera" && t.length === 1) {
        const dy = t[0]!.clientY - y0;
        const dx = t[0]!.clientX - x0;
        if (Math.hypot(dx, dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy)) return void (modo = "");
        modo = "arrasto";
        y0 = t[0]!.clientY;
        pegar();
      }
      if (!m || (modo !== "arrasto" && modo !== "pinca")) return;
      if (ev.cancelable) ev.preventDefault();
      if (modo === "pinca") {
        if (t.length < 2) return;
        e = entre(e0 + (1 - vao(t) / d0) * 1.6);
      } else e = entre(e0 + (y0 - t[0]!.clientY) / (m.aberto.alto - m.fechado.alto));
      const agora = performance.now();
      if (agora > ultimo.t) ritmo = (e - ultimo.e) / (agora - ultimo.t);
      ultimo = { e, t: agora };
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(pintar);
    };
    const fim = (ev: TouchEvent) => {
      if (modo !== "arrasto" && modo !== "pinca") return void (modo = "");
      modo = "";
      if (!m) return;
      if (ev.cancelable) ev.preventDefault(); // o dedo que arrastou não abre a tela cheia
      cancelAnimationFrame(quadro);
      const parado = performance.now() - ultimo.t > 120;
      const rapido = !parado && Math.abs(ritmo) > 0.0015;
      levar(rapido ? ritmo > 0 : e > (e0 > 0.5 ? 0.75 : 0.25));
    };
    /* o Safari trata a pinça como zoom da página */
    const semZoom = (ev: Event) => emPe() && ev.preventDefault();
    const virou = () => {
      if (!m) return;
      cancelAnimationFrame(quadro);
      assentar(e > 0.5);
    };
    const ativo = { passive: false } as const;
    area.addEventListener("touchstart", inicio, { passive: true });
    area.addEventListener("touchmove", andar, ativo);
    area.addEventListener("touchend", fim, ativo);
    area.addEventListener("touchcancel", fim, ativo);
    area.addEventListener("gesturestart", semZoom, ativo);
    window.addEventListener("resize", virou);
    return () => {
      cancelAnimationFrame(quadro);
      mudarRef.current = () => {};
      area.removeEventListener("touchstart", inicio);
      area.removeEventListener("touchmove", andar);
      area.removeEventListener("touchend", fim);
      area.removeEventListener("touchcancel", fim);
      area.removeEventListener("gesturestart", semZoom);
      window.removeEventListener("resize", virou);
      h.classList.remove("puxando");
      h.style.removeProperty("height");
      h.style.removeProperty("--some");
    };
  }, [heroi, tocando]);
  const mudar = useCallback((sim: boolean) => mudarRef.current(sim), []);
  return { encolhida: encolhida && tocando, mudar };
}
