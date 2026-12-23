/* Parede de telas: cenas de filmes abertos e fotos livres, inclinada e em movimento lento.
   As imagens ficam num arquivo só, img/mosaico.webp, com 5 colunas e 4 linhas. */
import type { CSSProperties } from "react";

const COLUNAS = 7;
const LINHAS = 5;
const TELAS = Array.from({ length: LINHAS }, (_, l) =>
  Array.from({ length: COLUNAS }, (_, c) => {
    const n = (l * COLUNAS + c) % 20;
    return {
      backgroundPosition: `${(n % 5) * 25}% ${(Math.floor(n / 5) * 100) / 3}%`,
      /* acendem do centro para as bordas */
      "--em": Math.hypot(c - 3, (l - 2) * 1.3).toFixed(2),
    } as CSSProperties;
  }),
);

export function Mosaico() {
  return (
    <div className="mosaico-tv" aria-hidden="true">
      <div className="parede">
        {TELAS.map((linha, l) => (
          <div className="linha-tv" key={l}>
            {linha.map((estilo, c) => (
              <i key={c} style={estilo} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
