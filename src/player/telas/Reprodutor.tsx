/* Controles do vídeo em tela inteira. */
import {
  ArrowLeft,
  AudioWaveform,
  Captions,
  Heart,
  ListVideo,
  Pause,
  PictureInPicture2,
  Play,
  Proportions,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Assinatura } from "../assinatura";
import { subtitulo, tempo, useTv } from "../contexto";
import { focar } from "../foco";
import { Motor, useMotor, type Encaixe } from "../motor";
import { emPe } from "../tela-cheia";
import { BotaoIcone, BotaoTelaCheia, Figura, Marca, pintar } from "../pecas";
import { ANIMACOES } from "../skins";
import { ecoar, Resposta, Sintonia, type Sentido } from "./Sintonia";
import { EscolhaIdioma } from "./EscolhaIdioma";
import { Programacao } from "../Programacao";

const ENCAIXES: [Encaixe, string][] = [
  ["contain", "original"],
  ["cover", "preencher"],
  ["fill", "esticar"],
];
/** O teclado conversa com os controles por este objeto. */
export const Controles = { visiveis: false, mostrar: () => {}, esconder: () => {} };

function Progresso() {
  const [, bate] = useState(0);
  useEffect(() => {
    const t = setInterval(() => bate((n) => n + 1), 500);
    return () => clearInterval(t);
  }, []);
  const k = Motor.dur ? Motor.pos / Motor.dur : 0;
  return (
    <div className="progresso">
      <span>{tempo(Motor.pos)}</span>
      <button
        type="button"
        id="prog"
        className="trilho f"
        role="slider"
        aria-label="Posição do filme"
        aria-valuemin={0}
        aria-valuemax={Math.round(Motor.dur)}
        aria-valuenow={Math.round(Motor.pos)}
        aria-valuetext={tempo(Motor.pos)}
        onClick={(e) => {
          if (!e.detail) return; // OK do controle: não muda a posição
          const r = e.currentTarget.getBoundingClientRect();
          Motor.irPara(((e.clientX - r.left) / r.width) * Motor.dur);
          bate((n) => n + 1);
        }}
      >
        <i style={{ transform: `scaleX(${k})` }} />
        <b style={{ left: `${k * 100}%` }} />
      </button>
      <span>{tempo(Motor.dur)}</span>
    </div>
  );
}

export function Reprodutor() {
  const tv = useTv();
  const m = useMotor();
  const [visivel, setVisivel] = useState(true);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const caixa = useRef<HTMLDivElement>(null);
  const c = tv.atual!;
  const preso = m.estado === "pausado" || m.estado === "bloqueado" || m.estado === "erro";
  const presoRef = useRef(preso);
  presoRef.current = preso;

  const esconder = useCallback(() => {
    if (presoRef.current || document.getElementById("lista")) return;
    setVisivel(false);
    (document.activeElement as HTMLElement | null)?.blur();
  }, []);
  const mostrar = useCallback(() => {
    clearTimeout(relogio.current);
    relogio.current = setTimeout(esconder, 4500);
    setVisivel(true);
    if (!document.getElementById("lista") && !caixa.current?.contains(document.activeElement))
      focar(document.getElementById("btPlay"));
  }, [esconder]);
  useEffect(() => {
    Object.assign(Controles, { mostrar, esconder });
    mostrar();
    return () => {
      clearTimeout(relogio.current);
      Controles.visiveis = false;
    };
  }, [mostrar, esconder, c.id]);
  useEffect(() => {
    if (preso) mostrar();
    else relogio.current = setTimeout(esconder, 3500);
    return () => clearTimeout(relogio.current);
  }, [preso, mostrar, esconder]);
  Controles.visiveis = visivel;

  /* a cena de abertura entra pelo lado para onde se foi */
  const sentido = useRef<Sentido>(0);
  const ir = (d: 1 | -1) => {
    sentido.current = d;
    tv.vizinho(d);
  };
  useEffect(() => {
    sentido.current = 0;
  }, [c.id]);
  /* no toque, arrastar para o lado troca de canal */
  const dedo = useRef<{ x: number; y: number } | null>(null);
  const arrastou = useRef(false);

  const toca = m.estado === "tocando" || m.estado === "carregando";
  const fav = tv.favoritos.includes(c.id);
  const girar = <T,>(l: [T, ...unknown[]][], sel: T) =>
    l[(l.findIndex((o) => o[0] === sel) + 1) % l.length]!;
  return (
    <div
      id="osd"
      ref={caixa}
      className={(visivel ? "on" : "") + (c.tipo === "radio" ? " radio" : "")}
      onPointerMove={(e) => e.pointerType !== "touch" && mostrar()}
      onPointerDown={(e) => {
        arrastou.current = false;
        dedo.current = null;
        if ((e.target as Element).closest("button, input")) return;
        ecoar(e.currentTarget, e.clientX, e.clientY);
        if (e.pointerType === "touch") dedo.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const d = dedo.current;
        dedo.current = null;
        if (!d || c.tipo === "filme") return;
        const dx = e.clientX - d.x;
        if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(e.clientY - d.y) * 1.5) return;
        arrastou.current = true;
        ir(dx < 0 ? 1 : -1);
      }}
      onClick={(e) => {
        if (arrastou.current) return;
        if ((e.target as Element).closest("button, input")) return mostrar();
        if (visivel) esconder();
        else mostrar();
      }}
      onDoubleClick={(e) => !(e.target as Element).closest("button, input") && tv.telaCheia()}
    >
      <Sintonia key={c.id} c={c} sentido={sentido.current} />
      {c.tipo === "radio" && (
        <div className="radio-nome">
          <b>{c.nome}</b>
          <span>
            {tv.db.categorias.find((x) => x.id === c.cat)?.nome} · {c.regiao}
          </span>
          <small>
            {tv.cfg.nome}, por {tv.cfg.dev}
          </small>
        </div>
      )}
      <div className="alto">
        <button
          type="button"
          className="icone f grande"
          aria-label="Voltar ao guia"
          title="Voltar ao guia"
          onClick={() => tv.setCheio(false)}
        >
          <ArrowLeft />
        </button>
        <Marca
          nome={tv.cfg.nome}
          ao={() => {
            tv.setCheio(false);
            tv.irTela("inicio");
          }}
        />
        <Assinatura ao={() => tv.setCheio(false)} />
        <BotaoTelaCheia grande />
      </div>
      <Resposta />
      {m.estado === "bloqueado" && (
        <button
          type="button"
          className="tocar central f"
          aria-label="Tocar"
          onClick={Motor.alternar}
        >
          <Play />
        </button>
      )}
      <div className="barra">
        <div className="entra canal-osd" key={c.id}>
          <span className="placa" style={pintar(c)} aria-hidden="true">
            <Figura c={c} />
          </span>
          <div className="quem-toca">
            <h1>{c.nome}</h1>
            <p>
              {[
                c.numero ? "Canal " + c.numero : "",
                tv.db.categorias.find((x) => x.id === c.cat)?.nome,
                subtitulo(c),
                c.lic,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="selos">
            {(c.tipo === "tv" || c.tipo === "radio") && <span className="vivo">Ao vivo</span>}
            {m.altura > 0 && <span className="selo">{m.altura}p</span>}
          </div>
        </div>
        <Programacao canal={c} />
        {c.tipo === "filme" && <Progresso />}
        <div className="comandos" data-trava="1">
          <BotaoIcone Icone={SkipBack} texto="Anterior" ao={() => ir(-1)} />
          {c.tipo === "filme" && (
            <BotaoIcone Icone={RotateCcw} texto="Voltar 15 s" ao={() => Motor.buscar(-15)} />
          )}
          <button
            type="button"
            id="btPlay"
            className="tocar f"
            aria-label={toca ? "Pausar" : "Continuar"}
            onClick={Motor.alternar}
          >
            {toca ? <Pause key="p" /> : <Play key="t" />}
          </button>
          {c.tipo === "filme" && (
            <BotaoIcone Icone={RotateCw} texto="Avançar 15 s" ao={() => Motor.buscar(15)} />
          )}
          <BotaoIcone Icone={SkipForward} texto="Próximo" ao={() => ir(1)} />
          <BotaoIcone Icone={ListVideo} texto="Canais" ao={() => tv.setLista(true)} />
          <span className="vao" />
          {Motor.web() && (
            <div className="volume">
              <BotaoIcone
                Icone={m.mudo || !m.volume ? VolumeX : Volume2}
                texto={m.mudo ? "Ligar som" : "Tirar som"}
                ao={() => Motor.volume(m.volume || 1, !m.mudo)}
              />
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={m.mudo ? 0 : m.volume}
                aria-label="Volume"
                tabIndex={-1}
                onChange={(e) => Motor.volume(+e.target.value)}
              />
            </div>
          )}
          {(m.idiomas.audios.length > 1 || m.idiomas.legendas.length > 0) && (
            <BotaoIcone
              Icone={Captions}
              texto="Idioma"
              ligado={m.idiomas.legenda !== "nao"}
              ao={() =>
                tv.dialogo({
                  titulo: "Áudio e legenda",
                  texto: "",
                  lado: true,
                  botoes: [["Pronto"]],
                  extra: <EscolhaIdioma />,
                })
              }
            />
          )}
          {Motor.web() && (
            <BotaoIcone
              Icone={PictureInPicture2}
              texto={emPe() ? "Miniatura" : "Flutuar"}
              ao={() => {
                if (emPe()) return tv.miniatura();
                tv.mudar({ flutua: true });
                tv.setCheio(false);
              }}
            />
          )}
          <BotaoIcone
            Icone={Heart}
            texto={fav ? "Nos favoritos" : "Favoritar"}
            ligado={fav}
            ao={() => tv.favoritar(c)}
          />
          {c.tipo === "radio" ? (
            <BotaoIcone
              Icone={AudioWaveform}
              texto="Animação"
              ao={() => {
                const [anima, nome] = girar(ANIMACOES, tv.anima);
                tv.mudar({ anima });
                tv.aviso("Animação: " + nome);
              }}
            />
          ) : (
            c.tipo !== "youtube" && (
              <BotaoIcone
                Icone={Proportions}
                texto="Encaixe"
                ao={() => {
                  const [ajuste, nome] = girar(ENCAIXES, tv.pref.ajuste ?? "contain");
                  tv.mudar({ ajuste });
                  tv.aviso("Imagem: " + nome);
                }}
              />
            )
          )}
        </div>
      </div>
    </div>
  );
}
