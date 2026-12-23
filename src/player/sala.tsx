/* Fundo das telas de entrada: uma sala de cinema que acende devagar. */
import { foto } from "./skins";

export function Sala() {
  return (
    <div className="sala" aria-hidden="true">
      <i style={{ backgroundImage: `url(${foto("filmes")})` }} />
    </div>
  );
}
