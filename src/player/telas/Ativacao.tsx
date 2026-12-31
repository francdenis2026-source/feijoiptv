import {
  Baby,
  Check,
  Clapperboard,
  Delete,
  LoaderCircle,
  MonitorPlay,
  Radio,
  Tv,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { focar } from "../foco";
import { useHoje } from "../hoje";
import { Instalar } from "../instalar";
import { Mural } from "../mural";
import { ativar, quemUsa, type Motivo } from "../nucleo";
import { Selo } from "../assinatura";
import { Sala } from "../sala";
import { BotaoTelaCheia, IrAoPainel, Marca } from "../pecas";
import type { Config } from "../tipos";

const PORQUE: Record<Motivo, string> = {
  removido: "Sua sessão foi encerrada. Digite seu PIN para entrar de novo.",
  outro:
    "Seu PIN foi usado em outro aparelho, e este saiu. Para voltar a assistir aqui, digite o PIN de novo.",
  bloqueado: "Este aparelho está bloqueado. Fale com quem passou o PIN.",
  vencido: "Seu acesso venceu. Peça a renovação a quem passou o PIN.",
};

const TRAZ = [
  { nome: "TV ao vivo", Icone: Tv },
  { nome: "Rádio", Icone: Radio },
  { nome: "Filmes", Icone: Clapperboard },
  { nome: "Séries", Icone: MonitorPlay },
  { nome: "Modo Kids", Icone: Baby },
];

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
  const hoje = useHoje();
  const cinco = useRef<HTMLButtonElement>(null);
  useEffect(() => focar(cinco.current), []);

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
      <Sala />
      <Mural />
      <div className="canto">
        <Instalar />
        <IrAoPainel grande />
        <BotaoTelaCheia grande />
      </div>
      <div className="texto">
        <Marca nome={cfg.nome} />
        <h1>Digite seu PIN</h1>
        <p>
          São os 6 números que você recebeu.{" "}
          <span className="regra">
            O PIN funciona em um aparelho por vez: ao entrar aqui, o anterior sai.
          </span>
        </p>
        <ul className="traz">
          {TRAZ.map(({ nome, Icone }) => (
            <li key={nome}>
              <Icone /> {nome}
            </li>
          ))}
        </ul>
        <div className="assinatura">
          <Selo dev={cfg.dev} texto="Desenvolvimento de aplicativos" />
        </div>
      </div>
      <div className={"teclado " + estado}>
        <div
          className={"casas" + (erro ? " treme" : "")}
          aria-label={`${codigo.length} de 6 dígitos`}
          role="status"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <span
              key={i}
              className={"casa" + (i === codigo.length ? " vez" : "") + (codigo[i] ? " cheia" : "")}
            >
              {/* o número não aparece: quem está perto da tela não lê o PIN */}
              {codigo[i] && "•"}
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
              <Check /> {quemUsa() ? `Olá, ${quemUsa()}` : "PIN aceito"}
            </span>
          )}
          {erro}
        </p>
        {estado === "digitando" && !erro && (
          <p className="resposta dica">Sem PIN? Fale com o administrador.</p>
        )}
      </div>
      <p className="lugar">Feijó-AC{hoje && `, ${hoje}`}</p>
    </div>
  );
}
