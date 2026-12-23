import { useEffect, useRef, useState } from "react";
import { partesDoNome, Simbolo } from "../pecas";
import { foto } from "../skins";
import type { Config } from "../tipos";

function vinheta() {
  try {
    const x = new AudioContext();
    if (x.state !== "running") return x;
    for (const [hz, em] of [
      [196, 0],
      [294, 0.35],
      [392, 0.7],
      [587, 1.15],
      [784, 1.7],
    ] as const) {
      const o = x.createOscillator();
      const g = x.createGain();
      const t = x.currentTime + 1 + em;
      o.type = "triangle";
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 2.2);
      o.connect(g).connect(x.destination);
      o.start(t);
      o.stop(t + 2.3);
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
      setTimeout(() => fim.current(), 550);
    };
    const t = setTimeout(sair, calmo ? 1800 : 5600);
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
      <div className="ceu" style={{ backgroundImage: `url(${foto("envira")})` }} />
      <div className="intro-letras">
        <div className="intro-marca">
          <i />
          <i />
          <i />
          <Simbolo fundo={false} />
        </div>
        <p className="intro-nome" aria-label={cfg.nome}>
          {[...cfg.nome].map((l, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={i >= a.length ? "ouro" : ""}
              style={{ animationDelay: `${1.7 + i * 0.06}s` }}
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
