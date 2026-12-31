/* Tela cheia: botão no computador; no celular e na TV entra sozinha no primeiro toque.
   Nenhum navegador deixa um site abrir em tela cheia antes de a pessoa tocar em algo. */
import { useSyncExternalStore } from "react";

type Raiz = HTMLElement & { webkitRequestFullscreen?: () => void };
type Doc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };

export const noAplicativo = () => !!(window.EnviraNativo || window.tizen);
export const ehTv = () =>
  /Tizen|Web0S|webOS|SMART-?TV|HbbTV|BRAVIA|GoogleTV|Android TV|CrKey|AFT[A-Z]/i.test(
    navigator.userAgent,
  );
export const ehCelular = () => !ehTv() && matchMedia("(pointer: coarse)").matches;
/** Telefone ou tablet em pé: a mesma medida que o CSS usa. */
export const emPe = () => matchMedia("(max-width: 900px) and (orientation: portrait)").matches;
/** Vira a tela junto com o vídeo. O iPhone não deixa: lá quem vira é a pessoa. */
export async function deitar(sim: boolean) {
  const o = screen.orientation as
    (ScreenOrientation & { lock?: (x: string) => Promise<void> }) | undefined;
  try {
    if (sim) await o?.lock?.("landscape");
    else o?.unlock();
  } catch {
    /* o aparelho não deixou: a tela continua como está */
  }
}
export const instalado = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
export const podeTelaCheia = () => {
  const r = document.documentElement as Raiz;
  return !!(r.requestFullscreen || r.webkitRequestFullscreen);
};
export const emTelaCheia = () => {
  const d = document as Doc;
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
};
export async function entrarTelaCheia() {
  const r = document.documentElement as Raiz;
  if (r.requestFullscreen) await r.requestFullscreen({ navigationUI: "hide" });
  else r.webkitRequestFullscreen?.();
}
export async function alternarTelaCheia() {
  const d = document as Doc;
  try {
    if (!emTelaCheia()) await entrarTelaCheia();
    else if (d.exitFullscreen) await d.exitFullscreen();
    else d.webkitExitFullscreen?.();
  } catch {
    /* o navegador recusou: a tela continua como está */
  }
}
/** Uma vez só: se a pessoa sair da tela cheia, a escolha dela vale. */
export function telaCheiaNoPrimeiroToque() {
  if (noAplicativo() || instalado() || !podeTelaCheia() || !(ehTv() || ehCelular()))
    return () => {};
  const nomes = ["pointerup", "touchend", "click", "keydown"];
  const parar = () => nomes.forEach((n) => window.removeEventListener(n, tentar, true));
  function tentar(e: Event) {
    /* entrar em tela cheia gasta o toque, e a instalação precisa dele */
    if ((e.target as Element | null)?.closest?.(".instalar")) return;
    if (emTelaCheia()) return parar();
    entrarTelaCheia().then(parar, () => {});
  }
  nomes.forEach((n) => window.addEventListener(n, tentar, true));
  return parar;
}
const ouvir = (f: () => void) => {
  const nomes = ["fullscreenchange", "webkitfullscreenchange"];
  nomes.forEach((n) => document.addEventListener(n, f));
  return () => nomes.forEach((n) => document.removeEventListener(n, f));
};
export const useTelaCheia = () => useSyncExternalStore(ouvir, emTelaCheia, () => false);
