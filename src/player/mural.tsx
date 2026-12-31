/* Parede curva de telas atrás do PIN: canais do catálogo e cenas, alternados.
   Cenas de Sintel, Tears of Steel, Big Buck Bunny e Caminandes: Blender Foundation, CC BY. */
import type { CSSProperties } from "react";
import { Nucleo } from "./nucleo";
import { Figura, pintar } from "./pecas";
import { imagem } from "./sitio";

/* 15 de cada: cinco colunas com três de cada, sem repetir */
const CENAS = [
  "sintel",
  "show",
  "bunny",
  "tears-neon",
  "vale",
  "lhama",
  "planeta",
  "tears-ponte",
  "projetor",
  "bunny-campo",
  "aurora",
  "lhama-por-do-sol",
  "ceu",
  "sintel-manha",
  "lhama-cerca",
];
const CANAIS = [
  "tv-brasil",
  "fifa",
  "kartoon-channel",
  "sbt",
  "wildearth",
  "tv-cultura",
  "tv-a-critica",
  "amazon-sat",
  "moviesphere",
  "vevo-pop",
  "rede-brasil",
  "curiosity-now",
  "trace-urban",
  "rede-minas",
  "baby-shark-tv",
];
/* número par, para a emenda da subida não juntar duas telas iguais */
const POR_COLUNA = 6;

export function Mural() {
  const canais = CANAIS.flatMap(
    (id) => Nucleo.db.canais.find((c) => c.id === id && !c.oculto) ?? [],
  );
  return (
    <div className="mural" aria-hidden="true">
      {[-2, -1, 0, 1, 2].map((k, col) => (
        <div key={k} style={{ "--k": k } as CSSProperties}>
          <b>
            {/* a lista vai duas vezes para a subida emendar sem salto */}
            {Array.from({ length: POR_COLUNA * 2 }, (_, i) => {
              const n = col * 3 + ((i % POR_COLUNA) >> 1);
              const c = (col + i) % 2 ? canais[n % canais.length] : undefined;
              if (c)
                return (
                  <i key={i} style={pintar(c)}>
                    <Figura c={c} nome ja />
                  </i>
                );
              const url = imagem(`/img/cenas/${CENAS[n % CENAS.length]}.webp`);
              return <i key={i} style={{ backgroundImage: `url(${url})` }} />;
            })}
          </b>
        </div>
      ))}
    </div>
  );
}
