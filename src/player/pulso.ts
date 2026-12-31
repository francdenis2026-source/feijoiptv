/* Sinal de vida: a cada 15 segundos, e sempre que o canal muda, o aparelho conta o que toca. */
import { Motor, ouvirMotor } from "./motor";
import { pulsar, type Ordem } from "./nucleo";

const PASSO = 15000;

/** Liga o envio. Devolve como desligar. */
export function ligarPulso(ao: (o: Ordem) => void) {
  let segundos = 0;
  let inicio = Date.now();
  let indo = false;
  let marca = "";
  let logo: ReturnType<typeof setTimeout> | undefined;

  const retrato = () => {
    const c = Motor.atual;
    const m = Motor.medida;
    const passou = Math.max(1, (Date.now() - inicio) / 1000);
    return {
      canal: c?.id ?? "",
      nome: c?.nome ?? "",
      estado: Motor.semSinal() ? "erro" : Motor.estado,
      altura: Math.round(Motor.altura),
      kbps: Motor.estado === "tocando" ? Math.round((m.bytes * 8) / 1000 / passou) : 0,
      bytes: Math.round(m.bytes),
      segundos,
      travadas: m.travadas,
    };
  };
  async function enviar() {
    if (indo) return; // sem o banco na partida, segue tentando
    indo = true;
    const d = retrato();
    try {
      const o = await pulsar(d);
      /* só zera o que chegou; sem internet, a conta continua somando */
      Motor.medida.bytes -= d.bytes;
      Motor.medida.travadas -= d.travadas;
      segundos -= d.segundos;
      inicio = Date.now();
      if (o) ao(o);
    } catch {
      /* tenta no próximo */
    }
    indo = false;
  }
  const conta = setInterval(() => {
    Motor.medir();
    if (Motor.estado === "tocando") segundos++;
  }, 1000);
  const ritmo = setInterval(() => void enviar(), PASSO);
  const parar = ouvirMotor(() => {
    const agora = `${Motor.atual?.id ?? ""} ${Motor.estado === "tocando"}`;
    if (agora === marca) return;
    marca = agora;
    clearTimeout(logo);
    logo = setTimeout(() => void enviar(), 2500);
  });
  const fora = () => void pulsar({ ...retrato(), estado: "fora" }, true).catch(() => {});
  const volta = () => document.visibilityState === "visible" && void enviar();
  window.addEventListener("pagehide", fora);
  document.addEventListener("visibilitychange", volta);
  void enviar();
  return () => {
    clearInterval(conta);
    clearInterval(ritmo);
    clearTimeout(logo);
    parar();
    window.removeEventListener("pagehide", fora);
    document.removeEventListener("visibilitychange", volta);
  };
}
