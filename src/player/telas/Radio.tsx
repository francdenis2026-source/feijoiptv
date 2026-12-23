import {
  Expand,
  Heart,
  Pause,
  Play,
  Radio as IconeRadio,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { gruposDe, useTv } from "../contexto";
import { useMotor } from "../motor";
import { Animacao, BotaoIcone, Filtros, Foto, Linha, Vazio } from "../pecas";
import { ANIMACOES, CORES } from "../skins";

export function Radio() {
  const tv = useTv();
  const { estado, denovo } = useMotor();
  const gs = gruposDe("radio", tv.db, tv.visiveis);
  const g = gs.find((x) => x.id === tv.cats["radio"]) ?? gs[0];
  if (!g)
    return (
      <Vazio Icone={IconeRadio} titulo="Nenhuma rádio aqui ainda">
        O dono da plataforma pode adicionar rádios pelo painel.
      </Vazio>
    );
  const r = tv.atual?.tipo === "radio" ? tv.atual : null;
  const toca = estado === "tocando" || estado === "carregando";
  const situacao =
    estado === "carregando"
      ? denovo
        ? "Tentando de novo…"
        : "Sintonizando…"
      : estado === "tocando"
        ? "Ao vivo"
        : estado === "bloqueado"
          ? "Aperte tocar para ouvir"
          : "Em pausa";
  return (
    <div className="v-radio">
      <section className={"aparelho" + (r ? " ligada" : "")}>
        {r ? (
          <div className="previa" id="previa" />
        ) : (
          <>
            <Foto nome="radio" />
            <div className="amostra-som" key={tv.anima}>
              <Animacao estilo={tv.anima} cores={CORES[tv.skin.id] ?? CORES["envira"]!} demo />
            </div>
          </>
        )}
        <div className="painel-radio">
          <div className="entra" key={r?.id ?? "nada"}>
            <p className="cat">
              {r ? (
                <>
                  <span className={"vivo" + (estado === "tocando" ? "" : " espera")}>
                    {situacao}
                  </span>
                  {gs.find((x) => x.id === r.cat)?.nome} · {r.regiao}
                </>
              ) : (
                `${gs.reduce((n, x) => n + x.itens.length, 0)} rádios ao vivo`
              )}
            </p>
            <h1>{r ? r.nome : "Escolha uma rádio"}</h1>
            {!r && <p className="desc">A animação acompanha o som enquanto você ouve.</p>}
          </div>
          <div className="controles-radio" data-trava="1">
            {r ? (
              <>
                <BotaoIcone Icone={SkipBack} texto="Anterior" ao={() => tv.vizinho(-1)} />
                <button
                  type="button"
                  className="tocar f"
                  aria-label={toca ? "Pausar" : "Tocar"}
                  onClick={() => tv.tocarAqui(r)}
                >
                  {toca ? <Pause key="p" /> : <Play key="t" />}
                </button>
                <BotaoIcone Icone={SkipForward} texto="Próxima" ao={() => tv.vizinho(1)} />
                <BotaoIcone
                  Icone={Heart}
                  texto={tv.favoritos.includes(r.id) ? "Favorita" : "Favoritar"}
                  ligado={tv.favoritos.includes(r.id)}
                  ao={() => tv.favoritar(r)}
                />
                <BotaoIcone Icone={Expand} texto="Ampliar" ao={() => tv.setCheio(true)} />
              </>
            ) : (
              <button type="button" className="bt pri f" onClick={() => tv.tocarAqui(g.itens[0]!)}>
                <Play /> Ouvir {g.itens[0]!.nome}
              </button>
            )}
          </div>
          <Filtros
            rotulo="Animação"
            classe="filtros fino"
            itens={ANIMACOES.map(([id, nome]) => ({ id, nome }))}
            sel={tv.anima}
            ao={(anima) => tv.mudar({ anima })}
          />
        </div>
      </section>
      <section className="estacoes">
        <Filtros
          rotulo="Categorias de rádio"
          itens={gs.map((x) => ({
            id: x.id,
            nome: x.nome.replace(/^Rádios d[aeo] /, "").replace(/^./, (l) => l.toUpperCase()),
          }))}
          sel={g.id}
          ao={(id) => tv.setCat("radio", id)}
        />
        <div className="linhas rola" data-trava="lista" key={g.id}>
          {g.itens.map((c, i) => (
            <Linha key={c.id} c={c} i={i} ao={tv.tocarAqui} />
          ))}
        </div>
      </section>
    </div>
  );
}
