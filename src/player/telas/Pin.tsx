/* Teclado do PIN do Modo Kids. Serve para toque, mouse, teclado e controle remoto. */
import { Delete } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { focar } from "../foco";
import { gravar, ler } from "../nucleo";
import { embaralhar } from "../sha256";

const ERROS = 5;
const PAUSA = 30_000;
export const temPin = () => !!ler<string>("kids.pin", "");

/** Cria o PIN (digitado duas vezes) ou confere o que já existe. */
export function Pin({ criar = false, ao }: { criar?: boolean; ao: () => void }) {
  const [pin, setPin] = useState("");
  const [primeiro, setPrimeiro] = useState("");
  const [erro, setErro] = useState("");
  const cinco = useRef<HTMLButtonElement>(null);
  useEffect(() => focar(cinco.current), []);

  const recusar = (t: string) => {
    setErro(t);
    setPin("");
  };
  const conferir = (p: string) => {
    if (criar) {
      if (!primeiro) {
        setPrimeiro(p);
        return setPin("");
      }
      if (p !== primeiro) {
        setPrimeiro("");
        return recusar("Os dois não são iguais. Escolha o PIN de novo.");
      }
      if (!gravar("kids.pin", embaralhar(p)))
        return recusar("Este aparelho não deixou guardar o PIN.");
      return ao();
    }
    const espera = ler("kids.espera", 0) - Date.now();
    if (espera > 0)
      return recusar(`Muitas tentativas. Espere ${Math.ceil(espera / 1000)} segundos.`);
    if (embaralhar(p) === ler("kids.pin", "")) {
      gravar("kids.erros", 0);
      return ao();
    }
    const n = ler("kids.erros", 0) + 1;
    gravar("kids.erros", n % ERROS);
    if (n >= ERROS) gravar("kids.espera", Date.now() + PAUSA);
    recusar(n >= ERROS ? "Muitas tentativas. Espere 30 segundos." : "PIN errado. Tente de novo.");
  };
  const por = (n: string) => {
    setErro("");
    const p = pin + n;
    setPin(p);
    if (p.length === 4) conferir(p);
  };
  const acoes = useRef({ por, apagar: () => {} });
  acoes.current = { por, apagar: () => setPin((p) => p.slice(0, -1)) };
  useEffect(() => {
    /* antes do player: lá os números trocam de canal e o Backspace fecha a janela */
    const t = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) acoes.current.por(e.key);
      else if (e.key === "Backspace") acoes.current.apagar();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", t, true);
    return () => window.removeEventListener("keydown", t, true);
  }, []);
  return (
    <div className="pin">
      <p role="alert">
        {erro ||
          (criar ? (primeiro ? "Digite de novo para confirmar." : "Escolha 4 números.") : "")}
      </p>
      <div className="casas" role="status" aria-label={`${pin.length} de 4 números`}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={"casa" + (i === pin.length ? " vez" : "") + (pin[i] ? " cheia" : "")}
          >
            {pin[i] && "•"}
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
        <span />
        <button type="button" className="tecla f" onClick={() => por("0")}>
          0
        </button>
        <button
          type="button"
          className="tecla f"
          aria-label="Apagar"
          onClick={() => acoes.current.apagar()}
        >
          <Delete />
        </button>
      </div>
    </div>
  );
}
