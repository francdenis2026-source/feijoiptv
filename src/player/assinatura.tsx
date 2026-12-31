/* Assinatura do desenvolvedor: monograma FD em linha e, embaixo do nome, o que ele faz. */
import { useEffect, useState } from "react";
import { useTv } from "./contexto";

const SERVICOS = ["Aplicativos", "Sites", "Players de TV", "Sistemas"];
const PASSO = 5000;
/** De onde é o desenvolvedor; aparece na abertura. */
export const CIDADE = "Feijó, Acre";

/** O F e o D dividem a mesma haste; o contorno do D é uma tela. */
export function Monograma() {
  return (
    <svg className="monograma" viewBox="0 0 32 32" aria-hidden="true">
      <path className="tela-d" pathLength="1" d="M9 5h7a11 11 0 0 1 0 22H9" />
      <path className="letra-f" pathLength="1" d="M9 27V5M9 11.5h9M9 17.5h6" />
      <circle cx="20.5" cy="17.5" r="1.7" />
    </svg>
  );
}

/** Só o desenho e o texto, para telas sem clique. */
export function Selo({ dev, texto }: { dev: string; texto: string }) {
  return (
    <>
      <Monograma />
      <span className="dizeres">
        <b>{dev}</b>
        <small key={texto}>{texto}</small>
      </span>
    </>
  );
}

export function Assinatura({ classe = "", ao }: { classe?: string; ao?: () => void }) {
  const tv = useTv();
  const [i, setI] = useState(0);
  const [parado, setParado] = useState(false);
  useEffect(() => {
    if (parado) return;
    const t = setInterval(() => {
      if (!document.hidden) setI((n) => (n + 1) % SERVICOS.length);
    }, PASSO);
    return () => clearInterval(t);
  }, [parado]);
  return (
    <button
      type="button"
      className={"assinatura f " + classe}
      aria-label={`${tv.cfg.dev} desenvolveu este aplicativo. Ver trabalho.`}
      title="Conheça o desenvolvedor"
      onPointerEnter={() => setParado(true)}
      onPointerLeave={() => setParado(false)}
      onClick={() => {
        ao?.();
        tv.irTela("sobre");
        setTimeout(() => document.querySelector(".v-sobre .dev")?.scrollIntoView(), 80);
      }}
    >
      <Selo dev={tv.cfg.dev} texto={SERVICOS[i]!} />
    </button>
  );
}
