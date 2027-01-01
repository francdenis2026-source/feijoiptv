import { Check, Delete, LoaderCircle, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { contar, useTv } from "../contexto";
import { disponiveis, useSinais } from "../disponibilidade";
import { focar } from "../foco";
import { useHoje } from "../hoje";
import { Instalar } from "../instalar";
import { ativar, pinLembrado, quemUsa, type Motivo } from "../nucleo";
import { Selo } from "../assinatura";
import { Parede } from "../parede";
import { BotaoTelaCheia, IrAoPainel, Marca } from "../pecas";
import type { Config } from "../tipos";

const PORQUE: Record<Motivo, string> = {
  removido: "Sua sessão foi encerrada. Digite seu PIN para entrar de novo.",
  outro:
    "Sua conta foi aberta em outro aparelho, e este saiu. Você pode continuar por aqui: o outro sai.",
  bloqueado: "Este aparelho está bloqueado. Fale com quem passou o PIN.",
  vencido: "Seu acesso venceu. Peça a renovação a quem passou o PIN.",
};

export function Ativacao({
  cfg,
  impedido,
  ao,
}: {
  cfg: Config;
  impedido: Motivo | null;
  ao: () => void;
}) {
  const [codigo, setCodigo] = useState("");
  const [estado, setEstado] = useState<"digitando" | "conferindo" | "certo">("digitando");
  const [erro, setErro] = useState(impedido ? PORQUE[impedido] : "");
  /* o PIN só aparece quando a pessoa pede, ou quando há um recado sobre ele */
  const [aberto, setAberto] = useState(!!impedido);
  /* saiu porque a conta abriu em outro lugar: volta com um toque, sem digitar */
  const [lembrado, setLembrado] = useState(() => (impedido === "outro" ? pinLembrado() : ""));
  const cinco = useRef<HTMLButtonElement>(null);
  const entrada = useRef<HTMLButtonElement>(null);
  useEffect(() => focar(aberto ? cinco.current : entrada.current), [aberto]);
  const fechar = () => {
    if (estado !== "digitando") return;
    setCodigo("");
    setErro("");
    setAberto(false);
  };
  const hoje = useHoje();
  const { visiveis } = useTv();
  const sinais = useSinais();
  const { partes } = useMemo(() => contar(disponiveis(visiveis, sinais)), [visiveis, sinais]);
  const n = (id: string) => partes.find((p) => p.id === id)?.n ?? 0;

  const por = (n: string) => {
    if (estado !== "digitando") return;
    setAberto(true);
    setErro("");
    setCodigo((c) => (c.length < 6 ? c + n : c));
  };
  const apagar = () => estado === "digitando" && setCodigo((c) => c.slice(0, -1));
  useEffect(() => {
    if (codigo.length < 6 || estado !== "digitando") return;
    setEstado("conferindo");
    ativar(codigo).then(
      () => {
        setEstado("certo");
        setTimeout(ao, 1100);
      },
      (e: Error) => {
        setErro(e.message);
        setCodigo("");
        setEstado("digitando");
      },
    );
  }, [codigo, estado, ao]);
  const acoes = useRef({ por, apagar });
  acoes.current = { por, apagar };
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) acoes.current.por(e.key);
      else if (e.key === "Backspace") acoes.current.apagar();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, []);
  return (
    <div id="ativar">
      <Parede />
      <header>
        <Marca nome={cfg.nome} />
        <Instalar />
        <BotaoTelaCheia />
      </header>
      <section className="convite">
        <h1>{cfg.frase}</h1>
        <p aria-live="polite" aria-atomic="true">
          {n("tv")} {n("tv") === 1 ? "canal" : "canais"}, {n("radio")} rádios e {n("filmes")} filmes
          e desenhos para assistir no celular, no computador e na TV.
        </p>
        <button
          type="button"
          ref={entrada}
          className="bt pri f"
          aria-haspopup="dialog"
          onClick={() => setAberto(true)}
        >
          Entrar
        </button>
      </section>
      <footer>
        <div className="assinatura">
          <Selo dev={cfg.dev} texto={"Feijó-AC" + (hoje && `, ${hoje}`)} />
        </div>
        <IrAoPainel />
      </footer>
      {aberto && (
        <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
          <div
            className={"folha " + estado}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-pin"
          >
            <button type="button" className="icone f fechar" aria-label="Fechar" onClick={fechar}>
              <X />
            </button>
            <h2 id="titulo-pin">Digite seu PIN</h2>
            <p className="recado" role="alert">
              {estado === "conferindo" ? (
                <>
                  <LoaderCircle className="gira" /> Conferindo…
                </>
              ) : estado === "certo" ? (
                <span className="ok">
                  <Check /> {quemUsa() ? `Olá, ${quemUsa()}` : "PIN aceito"}
                </span>
              ) : erro ? (
                <span className="falha">{erro}</span>
              ) : (
                "São os 6 números que você recebeu. Você só precisa digitar uma vez neste aparelho."
              )}
            </p>
            {lembrado && estado === "digitando" && (
              <button
                type="button"
                className="bt pri f continuar"
                onClick={() => {
                  setErro("");
                  setLembrado("");
                  setCodigo(lembrado);
                }}
              >
                Continuar neste aparelho
              </button>
            )}
            <div
              className={"pontos" + (erro ? " treme" : "")}
              aria-label={`${codigo.length} de 6 dígitos`}
              role="status"
            >
              {/* o número não aparece: quem está perto da tela não lê o PIN */}
              {Array.from({ length: 6 }, (_, i) => (
                <i key={i} className={i < codigo.length ? "cheio" : ""} />
              ))}
            </div>
            <div className="numeros">
              {[..."123456789"].map((x) => (
                <button
                  type="button"
                  key={x}
                  ref={x === "5" ? cinco : undefined}
                  className="f"
                  onClick={() => por(x)}
                >
                  {x}
                </button>
              ))}
              <button
                type="button"
                className="f"
                style={{ gridColumn: 2 }}
                onClick={() => por("0")}
              >
                0
              </button>
              <button type="button" className="f" aria-label="Apagar" onClick={apagar}>
                <Delete />
              </button>
            </div>
            <p className="ajuda">Sem PIN? Fale com o administrador.</p>
          </div>
        </div>
      )}
    </div>
  );
}
