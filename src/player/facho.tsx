/* A entrada: o projetor aceso e os canais do catálogo saindo da luz dele. */
import type { CSSProperties } from "react";
import { useTv } from "./contexto";
import { Figura, pintar } from "./pecas";
import { imagem } from "./sitio";

/* conhecidos de longe e com logotipo que se lê pequeno */
const CANAIS = ["tv-brasil", "sbt", "amazon-sat", "tv-cultura", "wildearth", "tv-a-critica"];
/* altura em que cada um se abre no facho: vizinhos na fila nunca saem para o mesmo lado */
const ALTURAS = [-1, 0.7, -0.35, 0.9, -0.75, 0.3];

export function Facho() {
  const { visiveis } = useTv();
  const canais = CANAIS.flatMap((id) => visiveis.find((c) => c.id === id) ?? []);
  return (
    <div className="projetor" aria-hidden="true">
      <div
        className="cena-projetor"
        style={{ backgroundImage: `url(${imagem("/img/fotos/entrada.webp")})` }}
      />
      <div className="facho">
        {canais.map((c, i) => (
          <i
            key={c.id}
            style={{ ...pintar(c), "--n": i / canais.length, "--y": ALTURAS[i] } as CSSProperties}
          >
            <Figura c={c} nome ja />
          </i>
        ))}
      </div>
    </div>
  );
}
