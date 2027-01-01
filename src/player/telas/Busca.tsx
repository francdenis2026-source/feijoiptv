import { Heart, Search, SearchX, X } from "lucide-react";
import { useDeferredValue, useRef, useState } from "react";
import { capasDe, useTv } from "../contexto";
import { correspondeCanal } from "../busca-canais";
import { Cartao, Filtros, Previa, Vazio } from "../pecas";
import type { Canal } from "../tipos";

const TIPOS = [
  { id: "favoritos", nome: "Favoritos" },
  { id: "tudo", nome: "Tudo" },
  { id: "tv", nome: "TV" },
  { id: "radio", nome: "Rádio" },
  { id: "filme", nome: "Filmes e desenhos" },
  { id: "series", nome: "Séries" },
  { id: "idiomas", nome: "Dois áudios ou espanhol" },
] as const;
type Filtro = (typeof TIPOS)[number]["id"];

export function Busca() {
  const tv = useTv();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filtro>(tv.favoritos.length ? "favoritos" : "tudo");
  const campo = useRef<HTMLInputElement>(null);
  const termo = useDeferredValue(q).trim();
  const cat = new Map(tv.db.categorias.map((c) => [c.id, c.nome]));
  const doTipo = (c: Canal) =>
    f === "tudo" ||
    (f === "favoritos"
      ? tv.favoritos.includes(c.id)
      : f === "tv"
        ? c.tipo === "tv" || c.tipo === "youtube" || c.tipo === "site"
        : f === "idiomas"
          ? (c.audios?.length ?? 0) > 1 || !!c.legendas?.includes("es")
          : f === "filme"
            ? !c.serie && (c.tipo === "filme" || c.cat === "filmes" || c.cat === "infantil")
            : f === "series"
              ? !!c.serie || c.cat === "series"
              : c.tipo === f);
  /* sem busca, cada série aparece uma vez só, pela capa */
  const soltos = !!termo || f === "favoritos";
  const achados = [
    ...capasDe(tv.visiveis),
    ...tv.visiveis.filter((c) => soltos || !c.serie),
  ].filter((c) => doTipo(c) && (!termo || correspondeCanal(c, termo, cat.get(c.cat))));
  const [limite, setLimite] = useState(80);
  const lista = achados.slice(0, limite);
  const titulo = termo
    ? `${achados.length} ${achados.length === 1 ? "resultado" : "resultados"}`
    : f === "favoritos"
      ? "Seus favoritos"
      : f === "tudo"
        ? "Todos os canais"
        : TIPOS.find((x) => x.id === f)!.nome;
  return (
    <div className={"v-busca" + (tv.atual ? " com-previa" : "")}>
      {tv.atual && (
        <aside className="ao-lado">
          <Previa vazio="" />
        </aside>
      )}
      <div className="procurar">
        <label className="campo grande">
          <Search aria-hidden="true" />
          <input
            ref={campo}
            className="f"
            value={q}
            onChange={(e) => {
              if (!q && f === "favoritos") setF("tudo");
              setLimite(80);
              setQ(e.target.value);
            }}
            placeholder="Canal, filme, série ou rádio"
            aria-label="Buscar canal, filme, série ou rádio"
          />
          {q && (
            <button
              type="button"
              className="icone f"
              aria-label="Limpar busca"
              onClick={() => {
                setQ("");
                campo.current?.focus();
              }}
            >
              <X />
            </button>
          )}
        </label>
        <Filtros
          rotulo="Mostrar"
          itens={[...TIPOS]}
          sel={f}
          ao={(tipo) => {
            setLimite(80);
            setF(tipo);
          }}
        />
      </div>
      <h2 aria-live="polite">{lista.length ? titulo : ""}</h2>
      {lista.length ? (
        <div className="grade rola" key={f + (termo ? "q" : "")}>
          {lista.map((c, i) => (
            <Cartao key={c.id} c={c} i={i} />
          ))}
          {lista.length < achados.length && (
            <button
              type="button"
              className="bt f mais-resultados"
              onClick={() => setLimite((n) => n + 80)}
            >
              Mostrar mais ({lista.length} de {achados.length})
            </button>
          )}
        </div>
      ) : f === "favoritos" && !termo ? (
        <Vazio Icone={Heart} titulo="Guarde aqui o que você mais assiste">
          Escolha um canal e toque em “Favoritar”. Ele aparece nesta tela.
        </Vazio>
      ) : (
        <Vazio Icone={SearchX} titulo={`Nada encontrado para “${q}”`}>
          Confira a escrita ou escolha “Tudo” para procurar em todos os canais.
        </Vazio>
      )}
    </div>
  );
}

/** Aba própria: aparece mesmo vazia, para a pessoa saber que existe e como encher. */
export function Favoritos() {
  const tv = useTv();
  const todos = [...capasDe(tv.visiveis), ...tv.visiveis];
  const lista = tv.favoritos.flatMap((id) => todos.find((c) => c.id === id) ?? []);
  return (
    <div className={"v-busca v-favoritos" + (tv.atual ? " com-previa" : "")}>
      {tv.atual && (
        <aside className="ao-lado">
          <Previa vazio="" />
        </aside>
      )}
      <h2 className="titulo-favoritos" aria-live="polite">
        Favoritos <small>{tv.estadoFavoritos}</small>
      </h2>
      {lista.length ? (
        <div className="grade rola">
          {lista.map((c, i) => (
            <Cartao key={c.id} c={c} i={i} />
          ))}
        </div>
      ) : (
        <Vazio Icone={Heart} titulo="Você ainda não tem favoritos">
          Toque no coração de um canal, rádio ou filme. Ele passa a aparecer aqui.
        </Vazio>
      )}
    </div>
  );
}
