import {
  Expand,
  GripVertical,
  Maximize,
  Minimize,
  Minimize2,
  Pause,
  Play,
  Radio,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useArrastar } from "./arrastar";
import { Motor, useMotor, useRecado } from "../motor";
import { alternarTelaCheia, emTelaCheia, podeTelaCheia, useTelaCheia } from "../tela-cheia";
import type { Canal } from "../tipos";

export function TelaCheiaPainel() {
  const cheia = useTelaCheia();
  const [erro, avisar] = useState(false);
  useEffect(() => {
    if (!erro) return;
    const timer = setTimeout(() => avisar(false), 3500);
    return () => clearTimeout(timer);
  }, [erro]);
  const titulo = cheia ? "Sair da tela cheia da página" : "Tela cheia da página";
  if (!podeTelaCheia()) return null;
  return (
    <button
      className="ic pagina-cheia"
      type="button"
      aria-label={titulo}
      title={titulo}
      aria-pressed={cheia}
      onClick={async () => {
        await alternarTelaCheia();
        avisar(cheia === emTelaCheia());
      }}
    >
      {cheia ? <Minimize /> : <Maximize />}
      {erro && <span role="status">O navegador não permitiu mudar a tela cheia.</span>}
    </button>
  );
}

export function AcoesPrevia({
  canal,
  abrir,
}: {
  canal: Canal;
  abrir: (canal: Canal, cheia: boolean) => void;
}) {
  if (canal.tipo === "site") return null;
  const mini = "Reproduzir em miniatura";
  const grande = "Reproduzir em tela cheia";
  return (
    <>
      <button
        className="ic ver-canal"
        type="button"
        title={mini}
        aria-label={mini + " · " + canal.nome}
        onClick={() => abrir(canal, false)}
      >
        <Play />
      </button>
      <button
        className="ic"
        type="button"
        title={grande}
        aria-label={grande + " · " + canal.nome}
        onClick={() => abrir(canal, true)}
      >
        <Expand />
      </button>
    </>
  );
}

/** Uma única reprodução por painel. Mudar o tamanho nunca reinicia o sinal. */
export function PreviaCanal({
  canal,
  grande,
  mudar,
  fechar,
}: {
  canal: Canal;
  grande: boolean;
  mudar: (grande: boolean) => void;
  fechar: () => void;
}) {
  const { quadro, arrastar, teclado, moveu } = useArrastar(grande);
  const palco = useRef<HTMLDivElement>(null);
  const { estado, mudo, volume, altura } = useMotor();
  const recado = useRecado();
  const [motivo, informar] = useState("");
  const { tipo } = canal;
  const tocando = estado === "tocando" || estado === "carregando";
  const repetir = ["fim", "erro", "externo"].includes(estado);
  const texto =
    estado === "carregando"
      ? recado
      : estado === "bloqueado"
        ? "Selecione Reproduzir para iniciar."
        : estado === "externo"
          ? "Este vídeo não permite reprodução no painel."
          : estado === "erro"
            ? motivo || "Não foi possível abrir este sinal."
            : estado === "fim"
              ? "Reprodução concluída"
              : estado === "pausado"
                ? "Pausado"
                : altura
                  ? `Reproduzindo · ${altura}p`
                  : "Reproduzindo";

  useLayoutEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    const caixa = quadro.current!;
    const area = palco.current!;
    Motor.iniciar(area);
    Motor.area(null);
    Motor.aviso = (_, info) => informar(info.motivo ?? "");
    caixa.focus({ preventScroll: true });
    return () => {
      Motor.aviso = () => {};
      Motor.parar();
      if (document.fullscreenElement === caixa) void document.exitFullscreen().catch(() => {});
      if (anterior?.isConnected) anterior.focus({ preventScroll: true });
    };
  }, [quadro]);

  useLayoutEffect(() => {
    // Alterações de nome, categoria ou visibilidade não reiniciam o vídeo.
    const atual = Motor.atual;
    if (atual?.id !== canal.id || atual.url !== canal.url || atual.tipo !== canal.tipo) {
      Motor.tocar(canal);
    }
  }, [canal]);

  useEffect(() => {
    const voltar = () => {
      if (document.querySelector("dialog[open]")) return false;
      if (grande) mudar(false);
      else fechar();
      return true;
    };
    window.voltar = voltar;
    const sair = (e: KeyboardEvent) => {
      if (e.key === "Escape" && voltar()) e.preventDefault();
    };
    const voltou = () => {
      if (document.fullscreenElement !== quadro.current) mudar(false);
    };
    window.addEventListener("keydown", sair);
    document.addEventListener("fullscreenchange", voltou);
    return () => {
      if (window.voltar === voltar) delete window.voltar;
      window.removeEventListener("keydown", sair);
      document.removeEventListener("fullscreenchange", voltou);
    };
  }, [grande, mudar, fechar, quadro]);

  useLayoutEffect(() => {
    const el = quadro.current!;
    if (!grande) {
      if (document.fullscreenElement === el) void document.exitFullscreen().catch(() => {});
      return;
    }
    // Se a página já está em tela cheia, mantém esse modo ao voltar à miniatura.
    if (!document.fullscreenElement && el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {
        // Em navegadores sem suporte, o CSS ocupa toda a área disponível.
      });
    }
  }, [grande, quadro]);

  const acao = repetir ? "Tentar novamente" : tocando ? "Pausar" : "Reproduzir";
  const tamanho = grande ? "Voltar à miniatura" : "Tela cheia do vídeo";
  const som = mudo ? "Ativar som" : "Silenciar";
  return (
    <section
      ref={quadro}
      className={"previa-admin" + (grande ? " ampliada" : "")}
      role={grande ? "dialog" : "region"}
      aria-modal={grande || undefined}
      tabIndex={-1}
      aria-label={"Reprodução de " + canal.nome}
    >
      <div className="previa-topo" {...arrastar}>
        {!grande && <GripVertical aria-hidden="true" className="previa-alca" />}
        <strong
          title={grande ? canal.nome : "Arraste para mover · " + canal.nome}
          tabIndex={grande ? undefined : 0}
          aria-label={grande ? undefined : canal.nome + " · Use as setas para mover a miniatura"}
          onKeyDown={teclado}
        >
          {canal.nome}
        </strong>
        <button
          className="ic"
          type="button"
          aria-label={tamanho}
          title={tamanho}
          onClick={() => mudar(!grande)}
        >
          {grande ? <Minimize2 /> : <Expand />}
        </button>
        <button
          className="ic"
          type="button"
          aria-label="Fechar reprodução"
          title="Fechar reprodução"
          onClick={fechar}
        >
          <X />
        </button>
      </div>
      <div
        className="previa-imagem"
        {...arrastar}
        onDoubleClick={() => {
          if (grande || !moveu.current) mudar(!grande);
        }}
      >
        <div ref={palco} className="previa-palco" />
        {tipo === "radio" && <Radio className="previa-radio" />}
        {estado === "carregando" && <span className="previa-espera" aria-hidden="true" />}
      </div>
      <div className="previa-controles">
        <button
          type="button"
          className="ic"
          aria-label={acao}
          title={acao}
          onClick={() => (repetir ? Motor.tocar(canal) : Motor.alternar())}
        >
          {repetir ? <RotateCw /> : tocando ? <Pause /> : <Play />}
        </button>
        <button
          type="button"
          className="ic"
          aria-label={som}
          title={som}
          onClick={() => Motor.volume(volume, !mudo)}
        >
          {mudo ? <VolumeX /> : <Volume2 />}
        </button>
        <span role="status">{texto}</span>
      </div>
    </section>
  );
}
