/* Tela de cinema curva feita com os cartazes dos filmes do catálogo (domínio público ou licença livre). */
import type { CSSProperties } from "react";
import { imagem } from "./sitio";

const CARTAZES = [
  "jejum-de-amor",
  "metropolis",
  "sherlock-jr",
  "o-homem-mosca",
  "a-general",
  "o-gabinete-do-dr-caligari",
  "gertie-a-dinossauro",
  "tears-of-steel",
  "o-fantasma-da-opera",
  "big-buck-bunny",
  "a-curva-do-destino",
  "em-busca-do-ouro",
  "sintel",
  "popeye-encontra-simbad",
  "o-grande-roubo-do-trem",
];
const POR_COLUNA = 4;

export function Mural() {
  return (
    <div className="mural" aria-hidden="true">
      {[-3, -2, -1, 0, 1, 2, 3].map((k, c) => (
        <div key={k} style={{ "--k": k } as CSSProperties}>
          <b>
            {/* a lista vai duas vezes para a subida emendar sem salto */}
            {Array.from({ length: POR_COLUNA * 2 }, (_, i) => {
              const n = CARTAZES[(c * POR_COLUNA + (i % POR_COLUNA)) % CARTAZES.length];
              const url = imagem(`/img/cartazes/${n}.webp`);
              return <i key={i} style={{ backgroundImage: `url(${url})` }} />;
            })}
          </b>
        </div>
      ))}
    </div>
  );
}
