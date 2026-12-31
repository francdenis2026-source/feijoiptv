/* Janela flutuante: o vídeo compacto por cima do guia. Arrasta, minimiza e volta ao lugar. */
import { AppWindow, Expand, Minus, Pause, PanelTopOpen, Play, Square, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { useTv } from "../contexto";
import { Motor, useMotor } from "../motor";
import { gravar, ler } from "../nucleo";
import { NoAr, Tocando } from "../pecas";
import { emPe } from "../tela-cheia";

/** x e y vão de 0 a 1 no espaço livre: assim a janela nunca sai da tela, nem quando a tela muda. */
interface Lugar {
  x: number;
  y: number;
  min: boolean;
}
const entre = (n: number) => Math.min(1, Math.max(0, n || 0));

export function Flutuante({ encaixar, parar }: { encaixar: () => void; parar: () => void }) {
  const tv = useTv();
  const m = useMotor();
  const caixa = useRef<HTMLElement>(null);
  const pega = useRef<{ x: number; y: number } | null>(null);
  const [l, setL] = useState<Lugar>(() => ler("flutua", { x: 0.98, y: 0.84, min: false }));
  const mudar = (n: Lugar) => {
    setL(n);
    gravar("flutua", n);
  };
  useLayoutEffect(encaixar, [encaixar, l]);

  const toca = m.estado === "tocando" || m.estado === "carregando";
  const botoes = [
    [toca ? Pause : Play, toca ? "Pausar" : "Continuar", Motor.alternar],
    /* na tela estreita do telefone cabem só os botões que importam */
    ...(emPe()
      ? []
      : [
          [
            l.min ? Square : Minus,
            l.min ? "Restaurar" : "Minimizar",
            () => mudar({ ...l, min: !l.min }),
          ] as const,
        ]),
    ...(Motor.podeSobrepor()
      ? [[AppWindow, "Deixar sobre outros programas", tv.sobrepor] as const]
      : []),
    [PanelTopOpen, "Voltar ao lugar", () => tv.mudar({ flutua: false })],
    ...(emPe() ? [] : [[Expand, "Ampliar", () => tv.setCheio(true)] as const]),
    [X, "Fechar", parar],
  ] as const;
  return (
    <section
      id="flutua"
      ref={caixa}
      aria-label="Janela flutuante"
      style={{
        left: l.x * 100 + "%",
        top: l.y * 100 + "%",
        transform: `translate(${-l.x * 100}%, ${-l.y * 100}%)`,
      }}
      onPointerDown={(e) => {
        if (e.button || (e.target as Element).closest("button")) return;
        const r = e.currentTarget.getBoundingClientRect();
        pega.current = { x: e.clientX - r.left, y: e.clientY - r.top };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const p = pega.current;
        if (!p) return;
        const r = e.currentTarget.getBoundingClientRect();
        setL({
          ...l,
          x: entre((e.clientX - p.x) / (window.innerWidth - r.width)),
          y: entre((e.clientY - p.y) / (window.innerHeight - r.height)),
        });
      }}
      onLostPointerCapture={() => {
        pega.current = null;
        gravar("flutua", l);
      }}
      onDoubleClick={(e) => !(e.target as Element).closest("button") && tv.setCheio(true)}
    >
      <header data-trava="1">
        <Tocando parado={m.estado !== "tocando"} />
        <b>{tv.atual?.nome}</b>
        {botoes.map(([Icone, texto, ao]) => (
          <button
            type="button"
            key={texto}
            className="icone f"
            aria-label={texto}
            title={texto}
            onClick={ao}
          >
            <Icone />
          </button>
        ))}
      </header>
      {!l.min && (
        <div id="flutua-video">
          <NoAr />
        </div>
      )}
    </section>
  );
}
