import { Cast, Monitor, Smartphone } from "lucide-react";
import { useEffect } from "react";
import { useTv, type Botao, type Tv } from "./contexto";
import { Motor, useMotor } from "./motor";
import { ehTv } from "./tela-cheia";
import { fonteTv, guiaEspelho, podeCast, prepararCast } from "./transmissao";

export function BotaoTransmitir({ grande = false }: { grande?: boolean }) {
  const tv = useTv();
  const { naTv } = useMotor();
  if (ehTv() || !tv.atual || tv.atual.tipo === "radio") return null;
  const texto = naTv ? "Transmissão na TV" : "Transmitir para a TV";
  return (
    <button
      type="button"
      className={"icone f transmitir" + (grande ? " grande" : "")}
      title={texto}
      aria-label={texto}
      aria-pressed={naTv}
      onClick={tv.transmitir}
    >
      <Cast aria-hidden="true" />
    </button>
  );
}

function Conexao({ pronto }: { pronto: (ok: boolean) => void }) {
  useEffect(() => {
    let ativo = true;
    void prepararCast().then((ok) => {
      if (ativo) pronto(ok);
    });
    return () => {
      ativo = false;
    };
  }, [pronto]);
  return <p role="status">Verificando Google Cast…</p>;
}

export function abrirTransmissao(tv: Tv) {
  const c = Motor.atual;
  if (!c || ehTv() || c.tipo === "radio") return;
  const titulo = "Transmitir para a TV";
  if (Motor.naTv()) {
    tv.dialogo({
      titulo: "Transmitindo na TV",
      texto: c.nome,
      botoes: [["Voltar ao aparelho", Motor.voltarDaTv, Smartphone], ["Continuar na TV"]],
    });
    return;
  }
  const espelhar = () => {
    const botoes: Botao[] = [];
    if (window.FeijoTela)
      botoes.push(["Abrir ajustes de transmissão", () => window.FeijoTela?.espelhar(), Monitor]);
    botoes.push(["Entendi"]);
    tv.dialogo({
      titulo: "Espelhar a tela",
      texto:
        guiaEspelho(
          navigator.userAgent,
          navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1,
        ) + " O espelhamento também mostra notificações. Para parar, desconecte a TV no sistema.",
      botoes,
    });
  };
  const fonte = fonteTv(c);
  const seletor = Motor.seletorTv();
  const mostrar = (cast: boolean, verificando = false) => {
    const botoes: Botao[] = [];
    if (cast || (seletor && !verificando))
      botoes.push([
        "Escolher TV",
        () => {
          if (Motor.atual !== c) return;
          const falha = () => {
            if (Motor.atual !== c) return;
            tv.dialogo({
              titulo: "Transmissão não iniciada",
              texto:
                "O envio foi cancelado, a TV não foi encontrada ou não aceitou este sinal. Você pode espelhar a tela em vez de enviar só o vídeo.",
              botoes: [["Espelhar a tela", espelhar, Monitor], ["Fechar"]],
            });
          };
          if (cast) {
            void Motor.transmitir(c).catch(falha);
          } else {
            try {
              void Promise.resolve(seletor?.()).catch(falha);
            } catch {
              falha();
            }
          }
        },
        Cast,
      ]);
    botoes.push(["Espelhar a tela", espelhar, Monitor], ["Fechar"]);
    const texto =
      cast || seletor || verificando
        ? "Conecte os dois aparelhos à mesma rede Wi-Fi. Escolher TV envia só o vídeo. Espelhar a tela mostra tudo o que aparece neste aparelho."
        : fonte
          ? "O envio direto não está disponível neste aparelho. Use o espelhamento do sistema."
          : "Este sinal não pode ser enviado diretamente à TV. Use o espelhamento do sistema.";
    tv.dialogo({
      titulo,
      texto,
      botoes,
      extra: verificando ? <Conexao pronto={(ok) => mostrar(ok)} /> : null,
    });
  };
  mostrar(false, !!fonte && podeCast());
}
