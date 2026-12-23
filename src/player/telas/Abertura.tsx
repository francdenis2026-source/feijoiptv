import { useEffect, useRef, useState } from "react";
import { partesDoNome, Simbolo } from "../pecas";
import type { Config } from "../tipos";

/** Água correndo e, quando as faixas se juntam, um acorde quente. */
function vinheta() {
  try {
    const x = new AudioContext();
    if (x.state !== "running") return x;
    const t0 = x.currentTime + 0.05;
    const ruido = x.createBuffer(1, x.sampleRate * 1.7, x.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const agua = x.createBufferSource();
    const filtro = x.createBiquadFilter();
    const ga = x.createGain();
    agua.buffer = ruido;
    filtro.type = "bandpass";
    filtro.Q.value = 1.4;
    filtro.frequency.setValueAtTime(240, t0);
    filtro.frequency.exponentialRampToValueAtTime(2600, t0 + 1.4);
    ga.gain.setValueAtTime(0.0001, t0);
    ga.gain.exponentialRampToValueAtTime(0.09, t0 + 1.1);
    ga.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.65);
    agua.connect(filtro).connect(ga).connect(x.destination);
    agua.start(t0);
    for (const [hz, em, forca] of [
      [110, 1.3, 0.2],
      [220, 1.3, 0.1],
      [277.2, 1.42, 0.09],
      [329.6, 1.54, 0.09],
      [440, 1.66, 0.08],
      [659.3, 2.1, 0.06],
      [880, 2.3, 0.045],
    ] as const) {
      const o = x.createOscillator();
      const g = x.createGain();
      const t = t0 + em;
      o.type = "triangle";
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(forca, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 2.6);
      o.connect(g).connect(x.destination);
      o.start(t);
      o.stop(t + 2.7);
    }
    return x;
  } catch {
    return null;
  }
}
/* as três faixas entram por lados diferentes e terminam no centro, onde nasce a marca */
const RIOS = [
  ["M-200 690C120 420 330 860 620 560S700 330 800 380", "#5a1fb0", "#a14bff"],
  ["M-200 170C160 20 330 420 640 250S740 330 830 330", "#ff9d2e", "#ffd25e"],
  ["M1800 760C1500 900 1360 420 1080 600S900 420 790 430", "#ff6a4d", "#d81e6b"],
] as const;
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
      setTimeout(() => fim.current(), 550);
    };
    const t = setTimeout(sair, calmo ? 1800 : 5200);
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
  const [a] = partesDoNome(cfg.nome);
  return (
    <div id="intro" className={saindo ? "sai" : ""}>
      <svg className="rios" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          {RIOS.map(([, a, b], i) => (
            <linearGradient key={a} id={"rio" + i}>
              <stop stopColor={a} />
              <stop offset="1" stopColor={b} />
            </linearGradient>
          ))}
        </defs>
        {RIOS.map(([d, a], i) => (
          <g key={a} stroke={`url(#rio${i})`}>
            <path className="leito" d={d} />
            <path
              className="agua"
              d={d}
              pathLength={1}
              style={{ animationDelay: `${i * 0.13}s` }}
            />
          </g>
        ))}
      </svg>
      <div className="intro-letras">
        <div className="intro-marca">
          <Simbolo fundo={false} />
        </div>
        <p className="intro-nome" aria-label={cfg.nome}>
          {[...cfg.nome].map((l, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={i >= a.length ? "ouro" : ""}
              style={{ animationDelay: `${2.05 + i * 0.055}s` }}
            >
              {l === " " ? "\u00a0" : l}
            </span>
          ))}
        </p>
        <p className="intro-frase">{cfg.frase}</p>
        <p className="intro-dev">
          Desenvolvido por {cfg.dev}, {cfg.cidade}
        </p>
      </div>
      <i className="intro-barra" />
    </div>
  );
}
