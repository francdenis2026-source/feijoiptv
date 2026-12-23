/* Animações das rádios, desenhadas em canvas. */
import { Motor } from "./motor";

export type Estilo = "rio" | "acai" | "seringueira" | "estrela" | "espectro";
const W = 960;
const H = 540;
const ruido = Array.from(
  { length: 400 },
  (_, i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1,
);
const r = (i: number) => ruido[((i % 400) + 400) % 400] ?? 0;

/** Liga uma animação a um canvas. `demo` simula música, para as prévias. Devolve como desligar. */
export function animar(
  canvas: HTMLCanvasElement,
  estilo: () => Estilo,
  cores: () => string[],
  demo = false,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const c = ctx;
  canvas.width = W;
  canvas.height = H;
  const niveis = new Array<number>(32).fill(0);
  const nv = (i: number) => niveis[i] ?? 0;
  let paleta: string[] = [];
  const cor = (i: number) => paleta[i] || "#000";
  let vivo = true;
  let ult = 0;
  const t0 = Date.now();
  function medir(t: number) {
    const e = demo ? null : Motor.espectro();
    const toca = demo || Motor.estado === "tocando";
    for (let i = 0; i < 32; i++) {
      let v = 0.03;
      if (e) v = (e[2 + Math.floor((i * i) / 14) + i] ?? 0) / 255;
      else if (toca) {
        const b = Math.pow(Math.max(0, Math.sin(t * Math.PI * 1.95)), 6);
        const k = i / 32;
        v =
          (0.25 + 0.35 * (1 - k)) * (0.55 + 0.45 * Math.sin(t * (1.7 + k * 5) + r(i * 7) * 9)) +
          b * (1 - k) * 0.45;
      }
      niveis[i] = nv(i) + (v - nv(i)) * (v > nv(i) ? 0.5 : 0.14);
    }
  }
  function media(a: number, b: number) {
    let s = 0;
    for (let i = a; i < b; i++) s += nv(i);
    return s / (b - a);
  }
  const D: Record<Estilo, (t: number) => void> = {
    rio: (t: number) => {
      const s = media(0, 5);
      c.globalAlpha = 0.95;
      c.fillStyle = cor(2);
      c.beginPath();
      c.arc(W * 0.5, H * 0.47, 70 + s * 42, 0, 7);
      c.fill();
      c.globalAlpha = 0.12;
      c.beginPath();
      c.arc(W * 0.5, H * 0.47, 125 + s * 110, 0, 7);
      c.fill();
      for (let k = 0; k < 6; k++) {
        const y = H * (0.5 + k * 0.085),
          a = 8 + k * 4 + nv(k * 5) * 46;
        c.globalAlpha = 1;
        c.fillStyle = k % 2 ? cor(1) : cor(0);
        c.beginPath();
        c.moveTo(0, H);
        for (let x = 0; x <= W; x += 12)
          c.lineTo(
            x,
            y +
              Math.sin(x * 0.008 + t * (0.9 - k * 0.1) + k * 1.7) * a * 0.6 +
              Math.sin(x * 0.019 - t * 0.7 + k) * a * 0.32,
          );
        c.lineTo(W, H);
        c.fill();
        c.globalAlpha = 0.55;
        c.strokeStyle = k % 2 ? cor(2) : cor(3);
        c.lineWidth = 1.5 + nv(k * 4) * 4;
        c.beginPath();
        for (let x = 0; x <= W; x += 12) {
          const yy =
            y +
            Math.sin(x * 0.008 + t * (0.9 - k * 0.1) + k * 1.7) * a * 0.6 +
            Math.sin(x * 0.019 - t * 0.7 + k) * a * 0.32;
          if (x) c.lineTo(x, yy);
          else c.moveTo(x, yy);
        }
        c.stroke();
      }
    },
    acai: (t: number) => {
      for (let g = 0; g < 11; g++) {
        const bx = W * (0.04 + g * 0.092),
          bal = Math.sin(t * 0.8 + g * 0.6) * 10,
          n = nv(g * 2 + 1);
        c.globalAlpha = 0.8;
        c.strokeStyle = cor(3);
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(bx, -10);
        c.quadraticCurveTo(bx + bal, H * 0.3, bx + bal * 2, H * (0.5 + n * 0.3));
        c.stroke();
        for (let b = 0; b < 15; b++) {
          const k = b / 15,
            yy = H * (0.03 + k * (0.5 + n * 0.32)),
            lado = (b % 2 ? 1 : -1) * (12 + r(g * 17 + b) * 7),
            xx = bx + bal * 2 * k * k + lado,
            rr = 9 + n * 9 * (0.5 + r(b * 3 + g));
          c.globalAlpha = 1;
          c.fillStyle = (b + g) % 5 === 0 ? cor(2) : cor(1);
          c.beginPath();
          c.arc(xx, yy, rr, 0, 7);
          c.fill();
          c.globalAlpha = 0.4;
          c.fillStyle = "#fff";
          c.beginPath();
          c.arc(xx - rr * 0.35, yy - rr * 0.35, rr * 0.2, 0, 7);
          c.fill();
        }
      }
    },
    seringueira: (t: number) => {
      c.save();
      c.translate(W / 2, H / 2);
      c.rotate(t * 0.05);
      for (let k = 17; k >= 0; k--) {
        const n = nv(k),
          R = 16 + k * 21 + n * 24;
        c.globalAlpha = 0.25 + n * 0.9;
        c.strokeStyle = k % 4 === 0 ? cor(2) : cor(3);
        c.lineWidth = 2 + n * 9;
        c.beginPath();
        for (let a = 0; a <= 60; a++) {
          const f = (a / 60) * Math.PI * 2,
            q =
              R + Math.sin(f * 3 + k * 0.4) * (5 + k * 0.7) + Math.sin(f * 7 + t * 0.6 + k) * n * 9;
          if (a) c.lineTo(Math.cos(f) * q, Math.sin(f) * q);
          else c.moveTo(Math.cos(f) * q, Math.sin(f) * q);
        }
        c.stroke();
      }
      c.restore();
    },
    estrela: (t: number) => {
      const s = media(0, 4);
      let i, a;
      c.save();
      c.translate(W / 2, H / 2);
      for (i = 0; i < 64; i++) {
        a = (i / 64) * Math.PI * 2 + t * 0.08;
        const n = niveis[i < 32 ? i : 63 - i] as number,
          q = 150 + n * 170;
        c.globalAlpha = 0.35 + n * 0.65;
        c.strokeStyle = i % 2 ? cor(2) : cor(3);
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(Math.cos(a) * 140, Math.sin(a) * 140);
        c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        c.stroke();
      }
      c.globalAlpha = 1;
      c.fillStyle = cor(1);
      c.beginPath();
      const R = 88 + s * 42;
      for (i = 0; i < 10; i++) {
        a = -Math.PI / 2 + (i * Math.PI) / 5;
        const z = i % 2 ? R * 0.42 : R;
        c.lineTo(Math.cos(a) * z, Math.sin(a) * z);
      }
      c.fill();
      c.restore();
    },
    espectro: (t: number) => {
      const l = W / 32;
      for (let i = 0; i < 32; i++) {
        const h = nv(i) * H * 0.72,
          n = Math.max(1, Math.round(h / 15));
        for (let k = 0; k < n; k++) {
          c.globalAlpha = 1;
          c.fillStyle = k > 18 ? cor(1) : k > 11 ? cor(2) : cor(3);
          c.fillRect(i * l + 4, H * 0.86 - k * 15, l - 8, 10);
        }
        c.globalAlpha = 0.16;
        c.fillRect(i * l + 4, H * 0.86 + 16, l - 8, Math.min(60, h * 0.2));
      }
    },
  };
  function passo(agora: number) {
    if (!vivo) return;
    requestAnimationFrame(passo);
    if (agora - ult < 32) return;
    ult = agora;
    paleta = cores();
    const t = (Date.now() - t0) / 1000;
    medir(t);
    c.globalAlpha = 1;
    c.fillStyle = cor(0);
    c.fillRect(0, 0, W, H);
    D[estilo()](t);
    c.globalAlpha = 1;
  }
  requestAnimationFrame(passo);
  return () => {
    vivo = false;
  };
}
