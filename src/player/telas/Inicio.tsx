import { ExternalLink, Heart, Play, RotateCcw, Tv as IconeTv } from "lucide-react";
import { gruposDe, subtitulo, tempo, useTv, type Tela } from "../contexto";
import { Cartao, Fila, Filtros, Foto, Linha, Previa, Vazio } from "../pecas";
import type { Canal } from "../tipos";

function descricao(c: Canal) {
  return (
    c.desc ||
    (c.tipo === "radio" ? "Rádio ao vivo, direto da emissora." : "Canal ao vivo, com sinal aberto.")
  );
}
function Ficha({ c, botoes = true }: { c: Canal; botoes?: boolean }) {
  const tv = useTv();
  const cat = tv.db.categorias.find((x) => x.id === c.cat)?.nome;
  const fav = tv.favoritos.includes(c.id);
  const ponto = tv.pontos[c.id];
  return (
    <div className="ficha">
      <div className="entra" key={c.id}>
        <p className="cat">
          {(c.tipo === "tv" || c.tipo === "radio") && <span className="vivo">Ao vivo</span>}
          {cat} · {subtitulo(c)}
        </p>
        <h1>{c.nome}</h1>
        <p className="desc">{descricao(c)}</p>
        {(c.lic || c.geo) && (
          <p className="lic">
            {[c.lic, c.geo && "Este sinal só abre no Brasil."].filter(Boolean).join(" ")}
          </p>
        )}
      </div>
      {botoes && (
        <div className="botoes" data-trava="1">
          <button type="button" className="bt pri f" onClick={() => tv.abrir(c)}>
            {c.tipo === "site" ? <ExternalLink /> : <Play />}
            {c.tipo === "site"
              ? "Abrir site oficial"
              : ponto
                ? "Continuar em " + tempo(ponto)
                : "Assistir"}
          </button>
          {!!ponto && (
            <button
              type="button"
              className="bt f"
              onClick={() => {
                delete tv.pontos[c.id];
                tv.abrir(c);
              }}
            >
              <RotateCcw /> Do início
            </button>
          )}
          <button
            type="button"
            className={"bt f" + (fav ? " ligado" : "")}
            aria-pressed={fav}
            onClick={() => tv.favoritar(c)}
          >
            <Heart /> {fav ? "Nos favoritos" : "Favoritar"}
          </button>
        </div>
      )}
    </div>
  );
}

/** Destaque grande no topo e uma categoria por vez embaixo. Serve para TV e para filmes. */
function Destaque({ tela }: { tela: Tela }) {
  const tv = useTv();
  const gs = gruposDe(tela, tv.db, tv.visiveis);
  const g = gs.find((x) => x.id === tv.cats[tela]) ?? gs[0];
  if (!g) return <SemCanais />;
  const c = (tv.foco && g.itens.find((x) => x.id === tv.foco?.id)) || g.itens[0]!;
  const filme = c.tipo === "filme";
  return (
    <div className={"destaque " + tela}>
      <section className="heroi">
        <div className="texto">
          {filme && c.logo && (
            <>
              <img
                className="borrao"
                key={"b" + c.id}
                src={c.logo}
                alt=""
                referrerPolicy="no-referrer"
              />
              <img className="cartaz" key={c.id} src={c.logo} alt="" referrerPolicy="no-referrer" />
            </>
          )}
          <Ficha c={c} />
        </div>
        <div className="midia">
          {tv.atual ? (
            <Previa vazio="" />
          ) : (
            <>
              <Foto nome={tela === "filmes" ? "filmes" : tv.skin.id} />
              {c.logo && !filme && (
                <img
                  className="selo-canal"
                  key={c.id}
                  src={c.logo}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={(e) => (e.currentTarget.hidden = true)}
                />
              )}
            </>
          )}
        </div>
      </section>
      <Filtros
        rotulo="Categorias"
        itens={gs}
        sel={g.id}
        ao={(id) => {
          tv.setCat(tela, id);
          const p = gs.find((x) => x.id === id)?.itens[0];
          if (p) tv.setFoco(p);
        }}
      />
      <Fila g={g} />
    </div>
  );
}
const SemCanais = () => (
  <Vazio Icone={IconeTv} titulo="Nenhum canal aqui ainda">
    O dono da plataforma pode adicionar canais pelo painel.
  </Vazio>
);

export function Filmes() {
  return <Destaque tela="filmes" />;
}
export function Inicio() {
  const tv = useTv();
  if (tv.formato === "fileiras") return <Destaque tela="inicio" />;
  const gs = gruposDe("inicio", tv.db, tv.visiveis);
  const g = gs.find((x) => x.id === tv.cats["inicio"]) ?? gs[0];
  if (!g) return <SemCanais />;
  const c = (tv.foco && g.itens.find((x) => x.id === tv.foco?.id)) || g.itens[0]!;
  const filtros = (classe?: string) => (
    <Filtros
      rotulo="Categorias"
      itens={gs}
      sel={g.id}
      ao={(id) => tv.setCat("inicio", id)}
      {...(classe ? { classe } : {})}
    />
  );
  if (tv.formato === "grade")
    return (
      <div className="v-grade">
        <aside>
          {filtros("filtros vertical")}
          <Previa vazio={tv.skin.id} />
        </aside>
        <section>
          <h2 key={g.id} className="entra">
            {g.nome}
          </h2>
          <div className="grade rola" key={g.id + "g"}>
            {g.itens.map((x, i) => (
              <Cartao key={x.id} c={x} i={i} />
            ))}
          </div>
        </section>
      </div>
    );
  if (tv.formato === "guia")
    return (
      <div className="v-guia">
        <section>
          {filtros()}
          <div className="linhas rola" data-trava="lista" key={g.id}>
            {g.itens.map((x, i) => (
              <Linha key={x.id} c={x} i={i} />
            ))}
          </div>
        </section>
        <aside>
          <Previa vazio={tv.skin.id} />
          <Ficha c={c} />
        </aside>
      </div>
    );
  return (
    <div className="v-televisor">
      <div className="movel">
        <Previa vazio={tv.skin.id} />
        <div className="controles">
          <span className="num">{c.numero || "–"}</span>
          <div
            className="dial"
            style={{ transform: `rotate(${((c.numero * 37) % 300) - 150}deg)` }}
          />
          <p>{c.nome}</p>
          <div className="grelha" />
        </div>
      </div>
      {filtros()}
      <Fila g={g} />
    </div>
  );
}
