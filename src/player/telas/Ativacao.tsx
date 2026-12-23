import { ArrowRight, Check, Delete, LoaderCircle, Pencil } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { focar } from "../foco";
import { ativar, gravar, quemUsa, type Motivo } from "../nucleo";
import { Selo } from "../assinatura";
import { Mosaico } from "../mosaico";
import { BotaoTelaCheia, IrAoPainel, Marca } from "../pecas";
import type { Config } from "../tipos";

const PORQUE: Record<Motivo, string> = {
  removido: "Sua sessão foi encerrada. Digite seu código para entrar de novo.",
  outro:
    "Seu código foi usado em outro aparelho, e este saiu. Para voltar a assistir aqui, digite o código de novo.",
  bloqueado: "Este aparelho está bloqueado. Fale com quem passou o código.",
  vencido: "Seu código venceu. Peça a renovação a quem passou o código.",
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
  const [nome, setNome] = useState(quemUsa);
  /* o nome vem antes do código: assim o aparelho já entra na lista com o dono */
  const [passo, setPasso] = useState<"nome" | "codigo">(nome ? "codigo" : "nome");
  const campo = useRef<HTMLInputElement>(null);
  const cinco = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (passo === "nome") campo.current?.focus();
    else focar(cinco.current);
  }, [passo]);
  const seguir = (e: FormEvent) => {
    e.preventDefault();
    const limpo = nome.replace(/[·<>]/g, "").replace(/\s+/g, " ").trim();
    if (limpo.length < 2) return setErro("Escreva seu nome para continuar.");
    gravar("quem", limpo);
    setNome(limpo);
    setErro("");
    setPasso("codigo");
  };

  const por = (n: string) => {
    if (estado !== "digitando") return;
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
        setTimeout(ao, 750);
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
    if (passo !== "codigo") return;
    const t = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) acoes.current.por(e.key);
      else if (e.key === "Backspace") acoes.current.apagar();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [passo]);
  return (
    <div id="ativar">
      <Mosaico />
      <div className="canto">
        <IrAoPainel grande />
        <BotaoTelaCheia grande />
      </div>
      <div className="texto">
        <Marca nome={cfg.nome} />
        <h1>{passo === "nome" ? "Qual é o seu nome?" : "Digite seu código"}</h1>
        <p>
          {passo === "nome"
            ? "Este aparelho fica registrado com ele. Na próxima tela você digita o código."
            : "Use o código de 6 dígitos que você recebeu. Ele funciona em um aparelho por vez: ao entrar aqui, o anterior sai."}
        </p>
        <div className="assinatura">
          <Selo dev={cfg.dev} texto="Desenvolvimento de aplicativos" />
        </div>
        {passo === "codigo" && (
          <button type="button" className="so-adm f" onClick={() => setPasso("nome")}>
            <Pencil /> Sou {nome}
          </button>
        )}
      </div>
      {passo === "nome" ? (
        <form className="teclado quem" onSubmit={seguir}>
          <label htmlFor="quem">Seu nome</label>
          <input
            id="quem"
            ref={campo}
            className={"f" + (erro ? " treme" : "")}
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              setErro("");
            }}
            maxLength={32}
            autoComplete="name"
            autoCapitalize="words"
            enterKeyHint="next"
            placeholder="Maria da Silva"
          />
          <button className="tecla seguir f">
            Continuar <ArrowRight />
          </button>
          <p className="resposta" role="alert">
            {erro}
          </p>
        </form>
      ) : (
        <div className={"teclado " + estado}>
          <div
            className={"casas" + (erro ? " treme" : "")}
            aria-label={`${codigo.length} de 6 dígitos`}
            role="status"
          >
            {Array.from({ length: 6 }, (_, i) => (
              <span
                key={i}
                className={
                  "casa" + (i === codigo.length ? " vez" : "") + (codigo[i] ? " cheia" : "")
                }
              >
                {codigo[i]}
              </span>
            ))}
          </div>
          <div className="teclas">
            {[..."123456789"].map((n) => (
              <button
                type="button"
                key={n}
                ref={n === "5" ? cinco : undefined}
                className="tecla f"
                onClick={() => por(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="tecla peq f"
              onClick={() => estado === "digitando" && setCodigo("")}
            >
              Limpar
            </button>
            <button type="button" className="tecla f" onClick={() => por("0")}>
              0
            </button>
            <button type="button" className="tecla f" aria-label="Apagar" onClick={apagar}>
              <Delete />
            </button>
          </div>
          <p className="resposta" role="alert">
            {estado === "conferindo" && (
              <>
                <LoaderCircle className="gira" /> Conferindo…
              </>
            )}
            {estado === "certo" && (
              <span className="ok">
                <Check /> Código aceito
              </span>
            )}
            {erro}
          </p>
        </div>
      )}
    </div>
  );
}
