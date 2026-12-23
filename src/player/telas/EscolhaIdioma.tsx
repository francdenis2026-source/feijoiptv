/* Conteúdo da janela "Áudio e legenda". */
import { Check } from "lucide-react";
import type { Faixa } from "../idiomas";
import { Motor, useMotor } from "../motor";

function Lista({
  titulo,
  itens,
  sel,
  ao,
}: {
  titulo: string;
  itens: Faixa[];
  sel: string;
  ao: (id: string) => void;
}) {
  return (
    <div role="group" aria-label={titulo}>
      <h3>{titulo}</h3>
      {itens.map((x) => (
        <button
          type="button"
          key={x.id}
          className={"idioma f" + (x.id === sel ? " ativa" : "")}
          aria-pressed={x.id === sel}
          onClick={() => ao(x.id)}
        >
          <Check /> {x.nome}
        </button>
      ))}
    </div>
  );
}

export function EscolhaIdioma() {
  const { idiomas: i } = useMotor();
  return (
    <div className="idiomas">
      {i.audios.length > 1 && (
        <Lista titulo="Áudio" itens={i.audios} sel={i.audio} ao={(id) => Motor.audio(id)} />
      )}
      {i.legendas.length > 0 && (
        <Lista
          titulo="Legenda"
          itens={[{ id: "nao", nome: "Sem legenda" }, ...i.legendas]}
          sel={i.legenda}
          ao={(id) => Motor.legenda(id)}
        />
      )}
      <p role="status">{i.recado}</p>
    </div>
  );
}
