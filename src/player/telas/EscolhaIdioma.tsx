/* Janela "Áudio e legenda": abre sobre o vídeo, no canto, para ver a mudança na hora. */
import { AudioLines, Captions, Check } from "lucide-react";
import type { ReactNode } from "react";
import { useTv } from "../contexto";
import type { Faixa, Idiomas } from "../idiomas";
import { Motor, useMotor } from "../motor";

const SIGLAS: [RegExp, string][] = [
  [/portugu/i, "PT"],
  [/ingl/i, "EN"],
  [/espanh/i, "ES"],
  [/franc/i, "FR"],
  [/alem/i, "DE"],
  [/italian/i, "IT"],
];
const sigla = (f: Faixa) =>
  f.id === "nao"
    ? "Não"
    : (SIGLAS.find(([r]) => r.test(f.nome))?.[1] ?? f.nome.slice(0, 2).toUpperCase());
const LETRAS = [
  [0.8, "Menor"],
  [1, "Normal"],
  [1.35, "Maior"],
] as const;

function Lista({
  titulo,
  icone,
  itens,
  sel,
  ao,
}: {
  titulo: string;
  icone: ReactNode;
  itens: Faixa[];
  sel: string;
  ao: (id: string) => void;
}) {
  return (
    <div role="group" aria-label={titulo}>
      <h3>
        {icone} {titulo}
      </h3>
      {itens.map((x) => {
        const [nome, nota] = x.nome.split(/\s*\(|\)/);
        return (
          <button
            type="button"
            key={x.id}
            className={"idioma f" + (x.id === sel ? " ativa" : "")}
            aria-pressed={x.id === sel}
            onClick={() => ao(x.id)}
          >
            <span className="sigla" aria-hidden="true">
              {sigla(x)}
            </span>
            <span className="qual">
              {nome}
              {nota && <small>{nota}</small>}
            </span>
            <Check />
          </button>
        );
      })}
    </div>
  );
}

export function EscolhaIdioma() {
  const tv = useTv();
  const { idiomas: i } = useMotor();
  const letra = tv.pref.letra ?? 1;
  return (
    <div className="idiomas">
      {i.audios.length > 1 && (
        <Lista
          titulo="Áudio"
          icone={<AudioLines />}
          itens={i.audios}
          sel={i.audio}
          ao={(id) => Motor.audio(id)}
        />
      )}
      {i.legendas.length > 0 && (
        <Lista
          titulo="Legenda"
          icone={<Captions />}
          itens={[{ id: "nao", nome: "Sem legenda" }, ...i.legendas]}
          sel={i.legenda}
          ao={(id) => Motor.legenda(id)}
        />
      )}
      {i.legendas.length > 0 && i.legenda !== "nao" && (
        <div className="letras" role="group" aria-label="Tamanho da legenda" data-trava="1">
          {LETRAS.map(([n, nome]) => (
            <button
              type="button"
              key={n}
              className={"f" + (n === letra ? " ativa" : "")}
              aria-pressed={n === letra}
              aria-label={"Letra " + nome.toLowerCase()}
              onClick={() => tv.mudar({ letra: n })}
            >
              <b style={{ fontSize: `${n * 1.25}rem` }}>A</b> {nome}
            </button>
          ))}
        </div>
      )}
      <p role="status">{i.recado}</p>
    </div>
  );
}

export const temIdiomas = (i: Idiomas) => i.audios.length > 1 || i.legendas.length > 0;
export const abrirIdiomas = (tv: ReturnType<typeof useTv>) =>
  tv.dialogo({
    titulo: "Áudio e legenda",
    texto: "",
    lado: true,
    botoes: [["Pronto"]],
    extra: <EscolhaIdioma />,
  });
