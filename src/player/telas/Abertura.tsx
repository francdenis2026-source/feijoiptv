import { useEffect, useRef, useState } from "react";
import { partesDoNome, Simbolo } from "../pecas";
import type { Config } from "../tipos";

/** Um grave curto quando a marca nasce e um acorde que se abre junto com o nome. */
function vinheta() {
  try {
    const x = new AudioContext();
    if (x.state !== "running") return x;
    const t0 = x.currentTime + 0.05;
    const filtro = x.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(260, t0);
    filtro.frequency.exponentialRampToValueAtTime(3200, t0 + 1.7);
    filtro.connect(x.destination);
    for (const [hz, em, sobe, dura, forca, forma] of [
      [55, 0.1, 0.05, 1.5, 0.34, "sine"],
      [110, 0.1, 0.05, 1.1, 0.12, "triangle"],
      [110, 1.1, 0.12, 2.6, 0.13, "triangle"],
      [164.8, 1.1, 0.2, 2.6, 0.08, "triangle"],
      [220, 1.1, 0.25, 2.6, 0.07, "triangle"],
      [277.2, 1.18, 0.25, 2.5, 0.06, "triangle"],
      [493.9, 1.3, 0.3, 2.3, 0.035, "sine"],
      [659.3, 1.42, 0.3, 2.2, 0.03, "sine"],
    ] as const) {
      const o = x.createOscillator();
      const g = x.createGain();
      const t = t0 + em;
      o.type = forma;
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(forca, t + sobe);
      g.gain.exponentialRampToValueAtTime(0.0006, t + dura);
      o.connect(g).connect(filtro);
      o.start(t);
      o.stop(t + dura + 0.05);
    }
    return x;
  } catch {
    return null;
  }
}
export function Abertura({ cfg, ao }: { cfg: Config; ao: () => void }) {
  const [saindo, setSaindo] = useState(false);
  const fim = useRef(ao);
  fim.current = ao;
  useEffect(() => {
    const som = vinheta();
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let acabou = false;
    const sair = () => {
      if (acabou) return;
      acabou = true;
      setSaindo(true);
      setTimeout(() => fim.current(), 450);
    };
    const t = setTimeout(sair, calmo ? 1800 : 4200);
    const tecla = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      sair();
    };
    window.addEventListener("keydown", tecla, true);
    window.addEventListener("pointerup", sair);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", tecla, true);
      window.removeEventListener("pointerup", sair);
      if (som && som.state !== "closed") void som.close();
    };
  }, []);
  const [a, b] = partesDoNome(cfg.nome);
  return (
    <div id="intro" className={saindo ? "sai" : ""}>
      <i className="intro-luz" />
      <div className="intro-cena">
        {/* o símbolo nasce no centro e abre espaço; o nome sai de trás dele */}
        <div className="intro-par">
          <div className="intro-marca">
            <Simbolo fundo={false} />
            <svg className="intro-brilho" viewBox="11 6 44 52" aria-hidden="true">
              <clipPath id="f-inteiro">
                <path d="M13 15h13v31c0 5-4 9-13 10z" />
                <path d="M13 13C25 3 35 20 53 9v11C36 32 25 15 13 26z" />
                <path d="M13 33c10-8 17 4 31-4v11c-13 9-21-4-31 5z" />
              </clipPath>
              <g clipPath="url(#f-inteiro)">
                <path className="feixe" d="M-14 0h11L-19 64h-11z" />
              </g>
            </svg>
          </div>
          <p className="intro-nome">
            <span>
              {a}
              <b>{b}</b>
            </span>
          </p>
        </div>
        <p className="intro-frase">{cfg.frase}</p>
        <p className="intro-dev">
          Desenvolvido por {cfg.dev}, {cfg.cidade}
        </p>
      </div>
    </div>
  );
}
