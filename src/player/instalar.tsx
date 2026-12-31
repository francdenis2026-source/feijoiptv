/* Instalar o site como aplicativo. O Android e o computador deixam abrir a instalação por um botão;
   no iPhone só a pessoa consegue, pelo menu do Safari. O convite é guardado em routes/__root.tsx. */
import { Download } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useTv } from "./contexto";
import { ehTv, instalado, noAplicativo } from "./tela-cheia";

interface Convite extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
declare global {
  interface Window {
    convite?: Convite | null;
  }
}

/* ao abrir, só o aplicativo instalado já está em tela cheia; o programa do Windows roda em localhost */
const dentro =
  noAplicativo() ||
  ehTv() ||
  instalado() ||
  matchMedia("(display-mode: fullscreen)").matches ||
  (!import.meta.env.DEV && location.hostname === "localhost");
const iPhone =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const NOMES = ["beforeinstallprompt", "appinstalled", "convite-usado"];
const ouvir = (f: () => void) => {
  NOMES.forEach((n) => window.addEventListener(n, f));
  return () => NOMES.forEach((n) => window.removeEventListener(n, f));
};
let feito = false;
window.addEventListener("appinstalled", () => (feito = true));
const jeito = () =>
  dentro || feito ? "" : window.convite ? "convite" : iPhone ? "iphone" : "menu";

/** Some para quem já está no aplicativo. Sem `sempre`, só aparece onde dá para instalar daqui. */
export function Instalar({ sempre = false }: { sempre?: boolean }) {
  const tv = useTv();
  const como = useSyncExternalStore(ouvir, jeito);
  if (!como || (como === "menu" && !sempre)) return null;
  const ensinar = () =>
    tv.dialogo({
      titulo: "Instalar o " + tv.cfg.nome,
      texto:
        como === "iphone"
          ? "Toque no botão Compartilhar do navegador (o quadrado com a seta para cima) e escolha “Adicionar à Tela de Início”."
          : "Abra o menu do navegador e escolha “Instalar” ou “Adicionar à tela inicial”. Se essa opção não aparecer, o aplicativo já pode estar instalado neste aparelho.",
      botoes: [["Entendi"]],
    });
  const instalar = async () => {
    const c = window.convite;
    if (!c) return ensinar();
    try {
      await c.prompt();
      if ((await c.userChoice).outcome === "accepted")
        tv.aviso(tv.cfg.nome + " instalado. Procure o ícone no aparelho.");
    } catch {
      ensinar();
    }
    window.convite = null; // cada convite do navegador só vale uma vez
    window.dispatchEvent(new Event("convite-usado"));
  };
  return (
    <button type="button" className="bt f instalar" onClick={() => void instalar()}>
      <Download /> Instalar aplicativo
    </button>
  );
}
