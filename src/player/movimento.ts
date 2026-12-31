/* Interação: cartões inclinam, botões puxam para o mouse, o toque solta uma onda, o favorito solta faíscas
   e a capa escolhida voa até ocupar a tela. Fica parado quando #tv tem a classe "calmo". */
import { flushSync } from "react-dom";
import type { Canal } from "./tipos";

const VIVOS = ".cartao, .heroi, .creditos, .opcao, .aparelho, .teclado, #osd, #intro";
const IMAS = ".icone, .bola, .tocar, .tecla";
const ONDAS = ".bt, .icone, .bola, .tecla, .filtro, .linha, .opcao";

const tela = () => document.getElementById("tv");
const calmo = () => !!tela()?.classList.contains("calmo");

function acompanhar(seletor: string, x: string, y: string) {
  let ultimo: HTMLElement | null = null;
  return (alvoDoMouse: Element, cx: number, cy: number) => {
    const alvo = alvoDoMouse.closest<HTMLElement>(seletor);
    if (alvo !== ultimo) {
      ultimo?.style.removeProperty(x);
      ultimo?.style.removeProperty(y);
      ultimo = alvo;
    }
    if (!alvo) return;
    const r = alvo.getBoundingClientRect();
    /* se a tela mudou embaixo do ponteiro, a conta passaria do limite e tiraria a peça do lugar */
    const parte = (n: number) => Math.max(-0.5, Math.min(0.5, n)).toFixed(3);
    alvo.style.setProperty(x, parte((cx - r.left) / r.width - 0.5));
    alvo.style.setProperty(y, parte((cy - r.top) / r.height - 0.5));
  };
}

function faiscas(b: Element) {
  const r = b.querySelector(".lucide-heart")!.getBoundingClientRect();
  for (let i = 0; i < 12; i++) {
    const f = document.createElement("i");
    f.className = "faisca";
    f.style.left = r.left + r.width / 2 + "px";
    f.style.top = r.top + r.height / 2 + "px";
    tela()?.appendChild(f);
    const a = (i / 12) * Math.PI * 2;
    const d = 34 + (i % 3) * 16;
    f.animate(
      [
        { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        {
          transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(0)`,
          opacity: 0,
        },
      ],
      { duration: 650, easing: "cubic-bezier(.1,.8,.3,1)" },
    ).onfinish = () => f.remove();
  }
}

/** A capa cresce do lugar dela até a tela inteira, por cima do vídeo que está abrindo. */
function voar(capa: Element) {
  const r = capa.getBoundingClientRect();
  const copia = capa.cloneNode(true) as HTMLElement;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (!document.getElementById("osd")) return; // abriu um aviso, não o vídeo
      copia.classList.add("voo");
      tela()?.appendChild(copia);
      const fim = { left: "0px", top: "0px", width: innerWidth + "px", height: innerHeight + "px" };
      copia.animate(
        [
          {
            left: r.left + "px",
            top: r.top + "px",
            width: r.width + "px",
            height: r.height + "px",
            opacity: 1,
          },
          { ...fim, opacity: 1, offset: 0.6 },
          { ...fim, opacity: 0 },
        ],
        { duration: 720, easing: "cubic-bezier(.3,.8,.2,1)", fill: "forwards" },
      ).onfinish = () => copia.remove();
    }),
  );
}

type Passagem = { finished: Promise<void> };
let passagem = 0;
/** Troca o conteúdo sem deixar a tela vazia: o que estava lá se dissolve no novo.
    "lista" troca o destaque e a grade; "grade" e "destaque", só um deles. `sentido` diz de onde a grade chega. */
export function trocar(oque: "lista" | "grade" | "destaque", muda: () => void, sentido = 1) {
  const d = document as Document & { startViewTransition?: (f: () => void) => Passagem };
  /* no destaque grande as telas já andam de um canal para o outro */
  const andam = oque === "destaque" && d.querySelector(".heroi.grande");
  if (!d.startViewTransition || calmo() || document.hidden || andam) return muda();
  const h = document.documentElement;
  const eu = ++passagem;
  h.dataset["troca"] = oque;
  h.style.setProperty("--sentido", String(sentido));
  const fim = () => {
    if (eu === passagem) delete h.dataset["troca"];
  };
  d.startViewTransition(() => flushSync(muda)).finished.then(fim, fim);
}

const vistos = new Set<string>();
/** Baixa os logotipos antes do clique, para a categoria já abrir com eles. */
export function adiantar(canais: Canal[]) {
  for (const { logo } of canais.slice(0, 18)) {
    if (!logo || vistos.has(logo)) continue;
    vistos.add(logo);
    const i = new Image();
    i.referrerPolicy = "no-referrer";
    i.src = logo;
  }
}

export function ligarMovimento() {
  let quadro = 0;
  const inclinar = acompanhar(VIVOS, "--px", "--py");
  const puxar = acompanhar(IMAS, "--mx", "--my");
  const mexer = (e: PointerEvent) => {
    if (e.pointerType === "touch" || calmo()) return;
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(() => {
      if (!(e.target instanceof Element)) return;
      inclinar(e.target, e.clientX, e.clientY);
      puxar(e.target, e.clientX, e.clientY);
    });
  };
  const apertar = (e: PointerEvent) => {
    const b = (e.target as Element).closest?.<HTMLElement>(ONDAS);
    if (!b || calmo() || (e.target as Element).closest(".amar")) return;
    const r = b.getBoundingClientRect();
    const o = document.createElement("span");
    const d = Math.max(r.width, r.height) * 2.2;
    o.className = "onda";
    o.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    o.addEventListener("animationend", () => o.remove());
    b.appendChild(o);
  };
  /* vale para mouse, toque e controle remoto; na captura, antes de a tela mudar */
  const clicar = (e: MouseEvent) => {
    if (calmo() || !(e.target instanceof Element)) return;
    const amar = e.target.closest(".amar");
    if (amar) {
      if (!amar.matches(".ligado")) faiscas(amar);
      return;
    }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.querySelector(".lucide-heart") && !b.matches(".ligado, .cartao, .linha")) faiscas(b);
    const capa = b.matches(".cartao") && b.querySelector(".capa");
    if (capa) voar(capa);
  };
  document.addEventListener("pointermove", mexer, { passive: true });
  document.addEventListener("pointerdown", apertar, { passive: true });
  document.addEventListener("click", clicar, true);
  return () => {
    cancelAnimationFrame(quadro);
    document.removeEventListener("pointermove", mexer);
    document.removeEventListener("pointerdown", apertar);
    document.removeEventListener("click", clicar, true);
  };
}
