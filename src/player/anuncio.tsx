/* Divulgação discreta do trabalho do desenvolvedor: um desenho que muda de forma e uma linha de texto. */
import { useEffect, useState } from "react";
import { useTv } from "./contexto";

const SERVICOS = [
  { forma: "site", nome: "Sites", texto: "Feitos para o seu negócio" },
  { forma: "app", nome: "Aplicativos", texto: "Para celular e TV" },
  { forma: "tv", nome: "Players de TV", texto: "Com a sua marca" },
  { forma: "painel", nome: "Sistemas", texto: "Para organizar o dia a dia" },
] as const;
const PASSO = 6000;

export function Anuncio({ fim }: { fim?: boolean }) {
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
  const s = SERVICOS[i]!;
  return (
    <button
      type="button"
      className={"anuncio f" + (fim ? " fim" : "")}
      aria-label={`${tv.cfg.dev} desenvolve sites, aplicativos, players de TV e sistemas. Ver trabalho.`}
      onPointerEnter={() => setParado(true)}
      onPointerLeave={() => setParado(false)}
      onClick={() => {
        tv.irTela("sobre");
        setTimeout(() => document.querySelector(".v-sobre .dev")?.scrollIntoView(), 80);
      }}
    >
      <span className={"desenho " + s.forma} aria-hidden="true">
        <i>
          <b />
          <b />
          <b />
        </i>
      </span>
      <span className="dizeres" aria-hidden="true">
        <small>{tv.cfg.dev} desenvolve</small>
        <span className="entra" key={s.forma}>
          <strong>{s.nome}</strong>
          <em>{s.texto}</em>
        </span>
      </span>
    </button>
  );
}
