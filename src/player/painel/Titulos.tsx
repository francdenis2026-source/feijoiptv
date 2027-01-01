/* Filmes e séries: cadastro, gênero e, nas séries, temporada e episódio. */
import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { capasDe, episodiosDe, idSerie, semAcento } from "../contexto";
import type { Canal, Catalogo } from "../tipos";
import { AcoesPrevia, TelaCheiaPainel } from "./PreviaCanal";
import { MarcaKids, marcarKids } from "./Kids";
import { Campo, idLivre, plural, slug, Tabela, type Janela, type Mesa } from "./vivo";

/** Categorias que servem de gênero: as de vídeo, as que já têm títulos e as vazias. */
const generosDe = (db: Catalogo) =>
  db.categorias.filter((g) => {
    if (["filmes", "infantil", "series"].includes(g.id)) return true;
    const itens = db.canais.filter((c) => c.cat === g.id);
    return !itens.length || itens.some((c) => c.tipo === "filme");
  });

export function Titulos({
  db,
  reproduzir,
  mudar,
  janela,
  confirmar,
  avisar,
}: {
  db: Catalogo;
  reproduzir: (canal: Canal, grande: boolean) => void;
  mudar: (f: (d: Catalogo) => void, ok?: string) => Promise<boolean>;
  janela: (j: Janela) => void;
  confirmar: Mesa["confirmar"];
  avisar: Mesa["avisar"];
}) {
  const [aba, setAba] = useState<"filmes" | "series">("filmes");
  const [q, setQ] = useState("");
  const [gen, setGen] = useState("");
  const generos = generosDe(db);
  const titulos = db.canais.filter((c) => c.tipo === "filme");
  const t = semAcento(q.trim());
  const passa = (c: Canal) =>
    (!gen || c.cat === gen) && (!t || semAcento(`${c.serie ?? ""} ${c.nome}`).includes(t));
  const todosFilmes = titulos.filter((c) => !c.serie);
  const todasSeries = capasDe(titulos);
  const filmes = todosFilmes.filter(passa).sort((a, b) => a.nome.localeCompare(b.nome));
  const series = todasSeries.filter((s) => episodiosDe(titulos, s.nome).some(passa));

  function editar(c?: Canal, serie = "") {
    const ehSerie = !!(c ? c.serie : serie) || (!c && aba === "series");
    const ultimo = episodiosDe(titulos, serie).at(-1);
    const n: Partial<Canal> = c ?? {
      serie,
      temp: ultimo?.temp ?? 1,
      ep: (ultimo?.ep ?? 0) + 1,
      cat: ultimo?.cat ?? (gen || (ehSerie ? "series" : "filmes")),
    };
    janela({
      titulo: `${c ? "Editar" : "Adicionar"} ${ehSerie ? "episódio" : "filme"}`,
      ok: "Salvar",
      corpo: (
        <div className="campos">
          <Campo
            nome="nome"
            rotulo={ehSerie ? "Nome do episódio" : "Nome do filme"}
            defaultValue={n.nome}
            required
            autoFocus
          />
          <Campo
            nome="url"
            rotulo="Link do vídeo (mp4 ou m3u8)"
            inputMode="url"
            defaultValue={n.url}
            required
          />
          <Campo
            nome="serie"
            rotulo={ehSerie ? "Série" : "Série (só se for um episódio)"}
            list="nomes-series"
            defaultValue={n.serie}
            required={ehSerie && !c}
          />
          <datalist id="nomes-series">
            {todasSeries.map((s) => (
              <option key={s.id} value={s.nome} />
            ))}
          </datalist>
          <div className="duas">
            <Campo
              nome="temp"
              rotulo="Temporada"
              type="number"
              min={1}
              defaultValue={n.temp ?? 1}
            />
            <Campo nome="ep" rotulo="Episódio" type="number" min={1} defaultValue={n.ep ?? 1} />
            <label>
              Gênero
              <select name="cat" defaultValue={n.cat}>
                {db.categorias
                  .filter((g) => g.id === n.cat || generos.includes(g))
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nome}
                    </option>
                  ))}
              </select>
            </label>
            <Campo nome="novo" rotulo="Ou crie um gênero" placeholder="Comédia" />
          </div>
          <Campo nome="logo" rotulo="Link da capa (opcional)" defaultValue={n.logo} />
          <Campo nome="desc" rotulo="Descrição (opcional)" defaultValue={n.desc} />
          <Campo nome="lic" rotulo="Licença ou autorização (opcional)" defaultValue={n.lic} />
          <MarcaKids c={n} />
        </div>
      ),
      ao: (f) => {
        const v = (k: string) => String(f.get(k) ?? "").trim();
        const url = v("url");
        const nomeSerie = v("serie");
        const temp = +v("temp") || 1;
        const ep = +v("ep") || 1;
        if (!v("nome")) return (avisar("Escreva o nome.", true), false);
        if (!/^https?:\/\//i.test(url) || /youtube\.com|youtu\.be/i.test(url)) {
          avisar(
            "Use o link direto do vídeo, começando com https://. YouTube não toca aqui.",
            true,
          );
          return false;
        }
        const irmaos = nomeSerie ? episodiosDe(titulos, nomeSerie) : [];
        const rep = irmaos.find((x) => x.id !== c?.id && (x.temp ?? 1) === temp && x.ep === ep);
        if (rep) {
          avisar(`A temporada ${temp} já tem o episódio ${ep}: ${rep.nome}.`, true);
          return false;
        }
        return mudar(
          (d) => {
            /* quem entra numa série que já existe segue o gênero dela */
            const entrou = !!irmaos.length && !irmaos.some((x) => x.id === c?.id);
            let cat = entrou && c ? irmaos[0]!.cat : v("cat");
            if (v("novo")) {
              let g = d.categorias.find((x) => slug(x.nome) === slug(v("novo")));
              if (!g)
                d.categorias.push((g = { id: idLivre(v("novo"), d.categorias), nome: v("novo") }));
              cat = g.id;
            }
            const { serie: _s, temp: _t, ep: _e, ...resto } = c ?? ({} as Canal);
            const novo: Canal = {
              ...resto,
              id: c?.id ?? idLivre(nomeSerie ? `${nomeSerie} ${temp} ${ep}` : v("nome"), d.canais),
              numero: c?.numero ?? 0,
              tipo: "filme",
              regiao: c?.regiao ?? "",
              nome: v("nome"),
              url,
              cat,
              logo: v("logo"),
              desc: v("desc"),
              lic: v("lic"),
              ...(nomeSerie ? { serie: irmaos[0]?.serie ?? nomeSerie, temp, ep } : {}),
            };
            marcarKids(novo, f);
            const i = d.canais.findIndex((x) => x.id === novo.id);
            if (i >= 0) d.canais[i] = novo;
            else d.canais.push(novo);
            /* a série inteira fica no mesmo gênero */
            for (const x of episodiosDe(d.canais, nomeSerie)) x.cat = cat;
          },
          `${v("nome")} foi salvo.`,
        );
      },
    });
  }
  const classificar = (ids: string[], cat: string) =>
    mudar((d) => {
      for (const c of d.canais) if (ids.includes(c.id)) c.cat = cat;
    }, "Gênero trocado.");
  const Genero = ({ nome, ids, cat }: { nome: string; ids: string[]; cat: string }) => (
    <select
      aria-label={"Gênero de " + nome}
      value={cat}
      onChange={(e) => void classificar(ids, e.target.value)}
    >
      {db.categorias
        .filter((g) => g.id === cat || generos.includes(g))
        .map((g) => (
          <option key={g.id} value={g.id}>
            {g.nome}
          </option>
        ))}
    </select>
  );
  const apagar = (nome: string, ids: string[], texto: string) =>
    confirmar(`Apagar ${nome}?`, texto, "Apagar", () =>
      mudar((d) => {
        d.canais = d.canais.filter((x) => !ids.includes(x.id));
      }, nome + " foi apagado."),
    );
  const nomeEditavel = (c: Canal) => (
    <td className="canal">
      <button className="nome" title="Editar" onClick={() => editar(c)}>
        {c.nome}
      </button>
      <small title={c.url}>{c.url}</small>
    </td>
  );
  const acoes = (c: Canal) => (
    <td className="ac">
      <AcoesPrevia canal={c} abrir={reproduzir} />
      <button
        className="ic"
        aria-label={(c.oculto ? "Mostrar " : "Ocultar ") + c.nome}
        title={c.oculto ? "Mostrar no player" : "Ocultar do player"}
        onClick={() =>
          void mudar(
            (d) => {
              const x = d.canais.find((y) => y.id === c.id)!;
              if (x.oculto) delete x.oculto;
              else x.oculto = true;
            },
            c.oculto ? c.nome + " voltou ao player." : c.nome + " ficou oculto.",
          )
        }
      >
        {c.oculto ? <EyeOff /> : <Eye />}
      </button>
      <button
        className="ic"
        aria-label={"Editar " + c.nome}
        title="Editar"
        onClick={() => editar(c)}
      >
        <Pencil />
      </button>
      <button
        className="ic per"
        aria-label={"Apagar " + c.nome}
        title="Apagar"
        onClick={() => apagar(c.nome, [c.id], "O título sai do player.")}
      >
        <Trash2 />
      </button>
    </td>
  );
  const renomear = (s: Canal) =>
    janela({
      titulo: "Renomear série",
      ok: "Salvar",
      corpo: <Campo nome="nome" rotulo="Nome" defaultValue={s.nome} required autoFocus />,
      ao: (f) => {
        const novo = String(f.get("nome")).trim();
        if (!novo) return false;
        if (idSerie(novo) !== s.id && todasSeries.some((x) => x.id === idSerie(novo))) {
          avisar("Já existe uma série com esse nome.", true);
          return false;
        }
        return mudar((d) => {
          for (const c of episodiosDe(d.canais, s.nome)) c.serie = novo;
        }, "Série renomeada.");
      },
    });

  return (
    <>
      <header className="cab">
        <div className="cab-titulo">
          <h1>Filmes e séries</h1>
          <TelaCheiaPainel />
        </div>
        <div className="cab-acoes">
          <button className="b pri" onClick={() => editar()}>
            <Plus /> {aba === "filmes" ? "Adicionar filme" : "Adicionar episódio"}
          </button>
        </div>
      </header>
      <div className="peneira abas-titulos">
        <button
          className={"b" + (aba === "filmes" ? " pri" : "")}
          aria-pressed={aba === "filmes"}
          onClick={() => setAba("filmes")}
        >
          Filmes ({todosFilmes.length})
        </button>
        <button
          className={"b" + (aba === "series" ? " pri" : "")}
          aria-pressed={aba === "series"}
          onClick={() => setAba("series")}
        >
          Séries ({todasSeries.length})
        </button>
      </div>
      <div className="peneira">
        <input
          type="search"
          aria-label="Buscar título"
          placeholder={aba === "filmes" ? "Buscar filme" : "Buscar série ou episódio"}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select aria-label="Gênero" value={gen} onChange={(e) => setGen(e.target.value)}>
          <option value="">Todos os gêneros</option>
          {generos.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nome}
            </option>
          ))}
        </select>
      </div>
      {aba === "filmes" && !!filmes.length && (
        <Tabela colunas={["Filme", "Gênero", ""]}>
          {filmes.map((c) => (
            <tr key={c.id} className={c.oculto ? "off" : ""}>
              {nomeEditavel(c)}
              <td>
                <Genero nome={c.nome} ids={[c.id]} cat={c.cat} />
              </td>
              {acoes(c)}
            </tr>
          ))}
        </Tabela>
      )}
      {aba === "series" && !!series.length && (
        <div className="series">
          {series.map((s) => {
            const eps = episodiosDe(titulos, s.nome);
            const ids = eps.map((c) => c.id);
            return (
              <details key={s.id} open={series.length === 1 || !!t}>
                <summary>
                  <b>{s.nome}</b> <small>{s.regiao}</small>
                </summary>
                <div className="peneira">
                  <Genero nome={s.nome} ids={ids} cat={s.cat} />
                  <button className="b" onClick={() => editar(undefined, s.nome)}>
                    <Plus /> Novo episódio
                  </button>
                  <button className="b" onClick={() => renomear(s)}>
                    <Pencil /> Renomear
                  </button>
                  <button
                    className="b per"
                    onClick={() =>
                      apagar(
                        s.nome,
                        ids,
                        `Sai do player com ${plural(ids.length, "episódio", "episódios")}.`,
                      )
                    }
                  >
                    <Trash2 /> Apagar série
                  </button>
                </div>
                <Tabela colunas={["Temporada", "Episódio", ""]}>
                  {eps.filter(passa).map((c) => (
                    <tr key={c.id} className={c.oculto ? "off" : ""}>
                      <td>
                        T{c.temp ?? 1} E{c.ep}
                      </td>
                      {nomeEditavel(c)}
                      {acoes(c)}
                    </tr>
                  ))}
                </Tabela>
              </details>
            );
          })}
        </div>
      )}
      {!(aba === "filmes" ? filmes : series).length && (
        <p className="nada">
          {q || gen
            ? "Nada com esse filtro. Limpe a busca ou escolha outro gênero."
            : aba === "filmes"
              ? "Nenhum filme ainda. Toque em “Adicionar filme”."
              : "Nenhuma série ainda. Toque em “Adicionar episódio” e escreva o nome da série."}
        </p>
      )}
    </>
  );
}
