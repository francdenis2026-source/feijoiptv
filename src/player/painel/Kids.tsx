/* Escolha do administrador: o que aparece no Modo Kids. */
import { INFANTIL, paraKids } from "../contexto";
import type { Canal } from "../tipos";

export const MarcaKids = ({ c }: { c: Partial<Canal> }) => (
  <label className="marcar">
    <input
      type="checkbox"
      name="kids"
      defaultChecked={c.cat === INFANTIL ? paraKids(c as Canal) : c.kids !== false}
    />{" "}
    Mostrar no Modo Kids (só vale em Desenhos e infantil)
  </label>
);
/** Fora da categoria infantil não guarda nada: o item nunca entra no Modo Kids. */
export function marcarKids(c: Canal, f: FormData) {
  if (c.cat === INFANTIL) c.kids = !!f.get("kids");
  else delete c.kids;
}
