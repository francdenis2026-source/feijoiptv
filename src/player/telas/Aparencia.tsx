import {
  AudioWaveform,
  Check,
  LayoutDashboard,
  MonitorCog,
  Palette,
  Server,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useTv, type Pref } from "../contexto";
import { Motor } from "../motor";
import { gravar, ler, Nucleo } from "../nucleo";
import { Animacao, Filtros, Simbolo } from "../pecas";
import {
  ANIMACOES,
  CORES,
  FORMATOS,
  foto,
  skinDe,
  SKINS,
  type Formato,
  type Opcao,
} from "../skins";
import type { Estilo } from "../visual";

const SECOES = [
  { id: "skin", nome: "Skin", Icone: Palette },
  { id: "formato", nome: "Formato", Icone: LayoutDashboard },
  { id: "anima", nome: "Animação", Icone: AudioWaveform },
  { id: "imagem", nome: "Imagem", Icone: MonitorCog },
  { id: "geral", nome: "Geral", Icone: Settings2 },
] as const;
type Secao = (typeof SECOES)[number]["id"];
const IMAGEM: Opcao[] = [
  ["contain", "Original", "Mostra a imagem inteira"],
  ["cover", "Preencher", "Corta as bordas"],
  ["fill", "Esticar", "Ocupa a tela toda"],
];
const COR: Opcao[] = [
  ["none", "Natural", "Como a emissora envia"],
  ["saturate(1.3) contrast(1.06)", "Vívida", "Cores mais fortes"],
  ["contrast(1.1) saturate(.88) sepia(.08)", "Cinema", "Tom mais quente e sóbrio"],
];
const QUALIDADE: Opcao[] = [
  ["auto", "Automática", "Acompanha a sua internet"],
  ["maxima", "Máxima", "Para internet boa"],
  ["economia", "Economia", "Gasta menos dados"],
];
const INICIO: Opcao[] = [
  ["guia", "Mostrar o guia", "Começa na lista de canais"],
  ["ultimo", "Último canal", "Volta para onde você parou"],
];

const MOVIMENTO: Opcao[] = [
  ["completo", "Completo", "Tudo se mexe e reage"],
  ["calmo", "Reduzido", "Quase sem movimento"],
];

/** Miniatura do player com a skin e o formato escolhidos. */
function Miniatura({
  skin,
  formato,
  anima,
  som,
}: {
  skin: string;
  formato: Formato;
  anima: Estilo;
  som: boolean;
}) {
  const s = skinDe(skin);
  const cartoes = (n: number) => Array.from({ length: n }, (_, i) => <i key={i} className="mc" />);
  const visor = <i className="mv" style={{ backgroundImage: `url(${foto(skin)})` }} />;
  return (
    <div className="miniatura" data-skin={skin} key={skin + formato + som}>
      <header>
        <Simbolo />
        <i className="on" />
        <i />
        <i />
        <i />
      </header>
      {som ? (
        <div className="m-som">
          <Animacao estilo={anima} cores={CORES[skin] ?? CORES["envira"]!} demo />
          <b>Rádio</b>
        </div>
      ) : (
        <div className={"m-" + formato}>
          {formato === "fileiras" && (
            <>
              <div className="mh">
                <span>
                  <b>{s.nome}</b>
                  <i className="ml" />
                  <i className="mb" />
                </span>
                {visor}
              </div>
              <div className="mf">{cartoes(6)}</div>
            </>
          )}
          {formato === "grade" && (
            <>
              <div className="ms">
                <i className="on" />
                <i />
                <i />
                <i />
                {visor}
              </div>
              <div className="mg">{cartoes(12)}</div>
            </>
          )}
          {formato === "guia" && (
            <>
              <div className="mlista">
                {Array.from({ length: 7 }, (_, i) => (
                  <i key={i} className={i === 1 ? "on" : ""} />
                ))}
              </div>
              <div>
                {visor}
                <b>{s.nome}</b>
              </div>
            </>
          )}
          {formato === "televisor" && (
            <>
              <div className="mt">
                {visor}
                <span>
                  <i />
                </span>
              </div>
              <div className="mf">{cartoes(7)}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
export function Aparencia() {
  const tv = useTv();
  const [secao, setSecao] = useState<Secao>("skin");
  const [olhando, setOlhando] = useState<Pref>({});
  const [servidor, setServidor] = useState(ler("servidor", ""));
  const mudarSecao = (s: Secao) => {
    setSecao(s);
    setOlhando({});
  };
  const skin = olhando.skin ?? tv.skin.id;
  const formato = olhando.formato ?? (olhando.skin ? skinDe(olhando.skin).formato : tv.formato);
  const anima = olhando.anima ?? (olhando.skin ? skinDe(olhando.skin).anima : tv.anima);

  function Opcoes<T extends string>({
    titulo,
    lista,
    chave,
    sel,
  }: {
    titulo?: string;
    lista: Opcao<T>[];
    chave: keyof Pref;
    sel: string;
  }) {
    return (
      <>
        {titulo && <h3>{titulo}</h3>}
        <div className="opcoes">
          {lista.map(([id, nome, desc]) => {
            const ver = () => setOlhando({ [chave]: id });
            const s = chave === "skin" ? skinDe(id) : null;
            return (
              <button
                type="button"
                key={id}
                className={"opcao f" + (id === sel ? " ativa" : "")}
                aria-pressed={id === sel}
                onFocus={ver}
                onMouseEnter={ver}
                onClick={() =>
                  tv.mudar(s ? { skin: id, formato: undefined, anima: undefined } : { [chave]: id })
                }
              >
                {s && (
                  <span className="amostra" style={{ backgroundImage: `url(${foto(id)})` }}>
                    {s.cores.map((c) => (
                      <i key={c} style={{ background: c }} />
                    ))}
                  </span>
                )}
                <b>{nome}</b>
                <small>{desc}</small>
                {id === sel && <Check className="certo" aria-label="Em uso" />}
              </button>
            );
          })}
        </div>
      </>
    );
  }
  const p = tv.pref;
  return (
    <div className="v-aparencia">
      <section className="vitrine">
        <Miniatura skin={skin} formato={formato} anima={anima} som={secao === "anima"} />
        <div className="legenda-vitrine">
          <h1>{skinDe(skin).nome}</h1>
          <p>
            {secao === "anima"
              ? `${ANIMACOES.find((a) => a[0] === anima)?.[1]}. Mexa e clique na prévia: ela responde.`
              : `${skinDe(skin).desc}. Formato ${FORMATOS.find((f) => f[0] === formato)?.[1]}.`}
          </p>
        </div>
      </section>
      <section className="ajustes" onMouseLeave={() => setOlhando({})}>
        <Filtros rotulo="Ajustes" itens={[...SECOES]} sel={secao} ao={mudarSecao} />
        <div className="rola corpo-ajustes entra" key={secao}>
          {secao === "skin" &&
            Opcoes({
              lista: SKINS.map((s): Opcao => [s.id, s.nome, s.desc]),
              chave: "skin",
              sel: tv.skin.id,
            })}
          {secao === "formato" && Opcoes({ lista: FORMATOS, chave: "formato", sel: tv.formato })}
          {secao === "anima" && (
            <>
              {Opcoes({ titulo: "No rádio", lista: ANIMACOES, chave: "anima", sel: tv.anima })}
              {Opcoes({
                titulo: "Movimento do aplicativo",
                lista: MOVIMENTO,
                chave: "movimento",
                sel: tv.calmo ? "calmo" : "completo",
              })}
            </>
          )}
          {secao === "imagem" && (
            <>
              {Opcoes({
                titulo: "Encaixe",
                lista: IMAGEM,
                chave: "ajuste",
                sel: p.ajuste ?? "contain",
              })}
              {Motor.web() &&
                Opcoes({ titulo: "Cor", lista: COR, chave: "filtro", sel: p.filtro ?? "none" })}
              {Opcoes({
                titulo: "Qualidade",
                lista: QUALIDADE,
                chave: "qualidade",
                sel: p.qualidade ?? "auto",
              })}
            </>
          )}
          {secao === "geral" && (
            <>
              {Opcoes({
                titulo: "Ao abrir",
                lista: INICIO,
                chave: "inicio",
                sel: p.inicio ?? "guia",
              })}
              <h3>Endereço do servidor</h3>
              <p className="nota">
                {Nucleo.online
                  ? "Conectado a " + Nucleo.base
                  : "Sem servidor: o player usa o catálogo que veio com ele."}
              </p>
              <form
                className="junto"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = servidor.trim();
                  gravar("servidor", v ? (/^https?:\/\//i.test(v) ? v : "https://" + v) : null);
                  location.reload();
                }}
              >
                <label className="campo">
                  <Server aria-hidden="true" />
                  <input
                    className="f"
                    value={servidor}
                    onChange={(e) => setServidor(e.target.value)}
                    placeholder="https://tv.seudominio.com.br"
                    aria-label="Endereço do servidor"
                  />
                </label>
                <button className="bt f">Salvar</button>
              </form>
              <h3>Administração</h3>
              <a className="bt f" href="/painel">
                <ShieldCheck /> Painel do dono
              </a>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
