/* Enquanto o canal abre: a marca dele no centro, ondas na cor da emissora e uma luz que segue o ponteiro.
   Quando a imagem chega, a cena se abre em círculo e mostra o vídeo. */
import { LoaderCircle, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMotor } from "../motor";
import { Figura, pintar } from "../pecas";
import type { Canal } from "../tipos";

export type Sentido = -1 | 0 | 1;

export function Sintonia({ c, sentido }: { c: Canal; sentido: Sentido }) {
  const { estado, denovo } = useMotor();
  const [cena, setCena] = useState<"cobre" | "abre" | "">(
    estado === "tocando" || estado === "pausado" ? "" : "cobre",
  );
  const [lado] = useState(sentido);
  useEffect(() => {
    if (estado === "tocando") setCena((x) => (x === "cobre" ? "abre" : x));
    else if (estado !== "carregando" && estado !== "parado") setCena("");
  }, [estado]);
  useEffect(() => {
    if (cena !== "abre") return;
    const t = setTimeout(() => setCena(""), 900);
    return () => clearTimeout(t);
  }, [cena]);
  const recado = denovo ? "Tentando de novo…" : "Sintonizando…";
  if (!cena)
    return estado === "carregando" ? (
      <div className="espera">
        <LoaderCircle className="gira" />
        {recado}
      </div>
    ) : null;
  return (
    <div
      className={`sintonia ${cena}` + (lado > 0 ? " da-direita" : lado < 0 ? " da-esquerda" : "")}
      style={pintar(c)}
    >
      <i className="iris" />
      <i className="luz" />
      <i className="anel" />
      <i className="anel" />
      <i className="anel" />
      <div className="centro">
        <span className="placa" aria-hidden="true">
          <Figura c={c} />
        </span>
        <p role="status">{recado}</p>
      </div>
    </div>
  );
}

/** Pausar e continuar respondem com o símbolo no meio da tela. */
export function Resposta() {
  const { estado } = useMotor();
  const antes = useRef(estado);
  const [sinal, setSinal] = useState<"pausa" | "toca" | "">("");
  useEffect(() => {
    const a = antes.current;
    antes.current = estado;
    if (a === "tocando" && estado === "pausado") setSinal("pausa");
    else if (a === "pausado" && estado === "tocando") setSinal("toca");
    else return;
    const t = setTimeout(() => setSinal(""), 700);
    return () => clearTimeout(t);
  }, [estado]);
  return sinal ? (
    <span className="resposta-play" key={sinal} aria-hidden="true">
      {sinal === "pausa" ? <Pause /> : <Play />}
    </span>
  ) : null;
}

/** Onda no ponto tocado. */
export function ecoar(area: HTMLElement, x: number, y: number) {
  if (document.getElementById("tv")?.classList.contains("calmo")) return;
  const e = document.createElement("i");
  e.className = "eco";
  e.style.left = x + "px";
  e.style.top = y + "px";
  area.appendChild(e);
  e.animate(
    [
      { transform: "translate(-50%,-50%) scale(0.1)", opacity: 0.9 },
      { transform: "translate(-50%,-50%) scale(1)", opacity: 0 },
    ],
    { duration: 650, easing: "cubic-bezier(.1,.7,.3,1)" },
  ).onfinish = () => e.remove();
}
