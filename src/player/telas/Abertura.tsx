import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CIDADE, Monograma } from "../assinatura";
import { Sala } from "../sala";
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
    const t = setTimeout(sair, calmo ? 2200 : 5000);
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
      <Sala />
      <div className="intro-cena">
        {/* o símbolo nasce no centro e abre espaço; o nome sai de trás dele */}
        <div className="intro-par">
          <div className="intro-marca">
            <Simbolo fundo={false} traca />
          </div>
          <p className="intro-nome">
            <span>
              {a}
              <b>{b}</b>
            </span>
          </p>
        </div>
        <p className="intro-frase">{cfg.frase}</p>
        {/* crédito de cinema: o monograma se desenha, a linha se abre e o nome sai dela */}
        <div className="intro-dev">
          <Monograma />
          <i />
          <p>
            <small>Desenvolvido por</small>
            <b>{cfg.dev}</b>
            <span>
              <MapPin aria-hidden="true" /> {CIDADE}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
