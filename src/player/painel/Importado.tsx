/* Confirmação ilustrada da importação: a lista entra na TV e o visto aparece. */
import type { ItemM3U } from "../m3u";

export const Importado = ({
  canais,
  total,
  recado,
}: {
  canais: ItemM3U[];
  total: number;
  recado: string;
}) => (
  <div className="importado">
    <svg viewBox="0 0 240 170" aria-hidden="true">
      <g className="folha">
        <path d="M92 6h42l14 14v58H92z" />
        <path className="dobra" d="M134 6v14h14" />
        <text x="120" y="42">
          M3U
        </text>
      </g>
      <rect className="tv" x="40" y="58" width="160" height="96" rx="14" />
      <rect className="tela" x="50" y="68" width="140" height="76" rx="7" />
      <path className="pe" d="M84 164h72" />
      <circle className="bola" cx="120" cy="106" r="27" />
      <path className="visto" pathLength="1" d="M108 107l9 9 16-19" />
      <path className="onda" d="M24 84q-13 22 0 44M216 84q13 22 0 44" />
    </svg>
    <p>{recado}</p>
    <dl className="soma">
      <div>
        <dt>Nesta lista</dt>
        <dd>{canais.length}</dd>
      </div>
      <div>
        <dt>Total no player</dt>
        <dd>{total}</dd>
      </div>
    </dl>
    <ul>
      {canais.slice(0, 8).map((c, i) => (
        <li key={i}>{c.nome}</li>
      ))}
      {canais.length > 8 && <li>e mais {canais.length - 8}</li>}
    </ul>
  </div>
);
