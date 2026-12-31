/* A entrada: uma parede inclinada de canais do catálogo e cenas de filmes, que sobe e desce devagar.
   Cenas de Sintel, Tears of Steel, Big Buck Bunny e Caminandes: Blender Foundation, CC BY. */
import { useTv } from "./contexto";
import { Figura, pintar } from "./pecas";
import { imagem } from "./sitio";

/* em cada coluna, três cenas e três canais, alternados */
const COLUNAS = [
  { cenas: ["tears-neon", "bunny", "sintel-manha"], canais: ["sbt", "tv-cultura", "rede-minas"] },
  { cenas: ["show", "lhama", "vale"], canais: ["amazon-sat", "moviesphere", "tv-brasil"] },
  {
    cenas: ["aurora", "lhama-por-do-sol", "planeta"],
    canais: ["tv-a-critica", "wildearth", "fifa"],
  },
  {
    cenas: ["tears-ponte", "bunny-campo", "ceu"],
    canais: ["rede-brasil", "vevo-pop", "curiosity-now"],
  },
];

export function Parede() {
  const { visiveis } = useTv();
  return (
    <div className="parede" aria-hidden="true">
      <div className="colunas">
        {COLUNAS.map(({ cenas, canais }) => {
          const quadros = cenas.flatMap((cena, i) => {
            const c = visiveis.find((x) => x.id === canais[i]);
            return [{ cena }, ...(c ? [{ c }] : [])] as { cena?: string; c?: typeof c }[];
          });
          return (
            <div key={cenas[0]}>
              {/* a lista vai duas vezes para o movimento emendar sem salto */}
              {[...quadros, ...quadros].map(({ cena, c }, i) =>
                c ? (
                  <i key={i} style={pintar(c)}>
                    <Figura c={c} nome ja />
                  </i>
                ) : (
                  <i
                    key={i}
                    style={{ backgroundImage: `url(${imagem(`/img/cenas/${cena}.webp`)})` }}
                  />
                ),
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
