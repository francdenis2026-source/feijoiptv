/* Animações das rádios, desenhadas em canvas. */
import { Motor } from "./motor";
import {
  luz,
  NOVAS,
  somar,
  type Desenho,
  type Nova,
  type Pulso,
  type Quadro,
} from "./visual-novas";

type Classica = "rio" | "acai" | "seringueira" | "estrela" | "espectro";
export type Estilo = Classica | Nova | "rodizio";
const RODIZIO: (Classica | Nova)[] = [
  "galaxia",
  "rio",
  "aurora",
  "vagalumes",
  "tunel",
  "acai",
  "relevo",
  "chuva",
  "estrela",
  "seringueira",
  "espectro",
];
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
  /* O lado menor mede sempre 540; o outro acompanha a tela, sem deformar o desenho. */
  let W = 960;
  let H = 540;
  /* Computador ganha nitidez e 60 quadros; TV e celular ficam na medida leve. */
  const forte =
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    (navigator.hardwareConcurrency || 2) >= 4;
  const nitidez = forte ? 1.5 : 1;
  function medida() {
    const l = canvas.clientWidth || 16;
    const a = canvas.clientHeight || 9;
    const k = Math.min(2.4, Math.max(0.42, l / a));
    W = Math.round(k >= 1 ? 540 * k : 540);
    H = Math.round(k >= 1 ? 540 : 540 / k);
    const w = Math.round(W * nitidez);
    const h = Math.round(H * nitidez);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  const niveis = new Array<number>(32).fill(0);
  const nv = (i: number) => niveis[i] ?? 0;
  let paleta: string[] = [];
  const cor = (i: number) => paleta[i] || "#000";
  let vivo = true;
  let ult = 0;
  const t0 = Date.now();
  function medir(t: number, dt: number) {
    const passos = dt * 30;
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
      niveis[i] = nv(i) + (v - nv(i)) * (1 - Math.pow(v > nv(i) ? 0.5 : 0.86, passos));
    }
  }
  function media(a: number, b: number) {
    let s = 0;
    for (let i = a; i < b; i++) s += nv(i);
    return s / (b - a);
  }
  /* ---------- a mão: mouse, toque e controle ---------- */
  const alvo = { x: W / 2, y: H / 2, perto: 0 };
  const mao = { ...alvo };
  let pulsos: Pulso[] = [];
  let novos: Pulso[] = [];
  let sai = 0;
  const parado = () => !!document.querySelector("#tv.calmo");
  /** Empurrão que cada toque dá, chegando depois a quem está longe (0 a 1). */
  function tranco(t: number, longe: number) {
    let s = 0;
    for (const p of pulsos) {
      const f = t - p.t - longe * 0.9;
      if (f > 0) s += Math.exp(-f * 4) * Math.sin(Math.min(1, f * 14) * 1.57) * 0.75;
    }
    return s;
  }
  function onde(e: PointerEvent) {
    const q = canvas.getBoundingClientRect();
    const x = (e.clientX - q.left) / (q.width || 1);
    const y = (e.clientY - q.top) / (q.height || 1);
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x: x * W, y: y * H } : null;
  }
  function pulsar(x: number, y: number) {
    if (parado()) return;
    const p = { x, y, t: (Date.now() - t0) / 1000 };
    pulsos = [p, ...pulsos].slice(0, 5);
    novos.push(p);
  }
  const mover = (e: PointerEvent) => {
    const p = parado() ? null : onde(e);
    alvo.perto = p ? 1 : 0;
    if (!p) return;
    if (mao.perto < 0.02) Object.assign(mao, p);
    Object.assign(alvo, p);
    window.clearTimeout(sai);
    sai = window.setTimeout(() => (alvo.perto = 0), 4000);
  };
  const tocar = (e: PointerEvent) => {
    mover(e);
    const p = onde(e);
    if (p) pulsar(p.x, p.y);
  };
  const soltar = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") alvo.perto = 0;
  };
  const LADO: Record<string, [number, number]> = {
    ArrowLeft: [0.2, 0.5],
    ArrowRight: [0.8, 0.5],
    ArrowUp: [0.5, 0.25],
    ArrowDown: [0.5, 0.8],
    Enter: [0.5, 0.5],
  };
  const tecla = (e: KeyboardEvent) => {
    const l = LADO[e.key];
    if (l && !e.repeat) pulsar(l[0] * W, l[1] * H);
  };
  window.addEventListener("pointermove", mover, { passive: true });
  window.addEventListener("pointerdown", tocar, { passive: true });
  window.addEventListener("pointerup", soltar, { passive: true });
  window.addEventListener("pointercancel", soltar, { passive: true });
  window.addEventListener("keydown", tecla);

  const D: Record<Classica, (t: number) => void> = {
    rio: (t: number) => {
      const s = media(0, 5);
      const sx = W * 0.5 + (mao.x - W * 0.5) * mao.perto * 0.35;
      const onda = (x: number) => {
        const d = (x - mao.x) / (W * 0.12);
        let v = -Math.exp(-d * d) * mao.perto * 34;
        for (const p of pulsos) {
          const f = t - p.t;
          const g = (Math.abs(x - p.x) - f * W * 0.4) / (W * 0.05);
          v -= Math.exp(-g * g) * Math.max(0, 1 - f / 1.8) * 60;
        }
        return v;
      };
      c.globalAlpha = 0.95;
      c.fillStyle = cor(2);
      c.beginPath();
      c.arc(sx, H * 0.47, 70 + s * 42, 0, 7);
      c.fill();
      c.globalAlpha = 0.12;
      c.beginPath();
      c.arc(sx, H * 0.47, 125 + s * 110, 0, 7);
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
              onda(x) * (0.4 + k * 0.12) +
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
            onda(x) * (0.4 + k * 0.12) +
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
        const bx = W * (0.04 + g * 0.092);
        let sopro = 0;
        const dm = (bx - mao.x) / (W * 0.16);
        sopro += Math.sign(dm || 1) * Math.exp(-dm * dm) * mao.perto * 26;
        for (const p of pulsos) {
          const f = t - p.t;
          const d = (bx - p.x) / (W * 0.3);
          sopro += Math.sign(d || 1) * Math.exp(-d * d) * Math.exp(-f * 1.6) * Math.cos(f * 7) * 46;
        }
        const bal = Math.sin(t * 0.8 + g * 0.6) * 10 + sopro,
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
      c.translate(
        W / 2 + (mao.x - W / 2) * mao.perto * 0.18,
        H / 2 + (mao.y - H / 2) * mao.perto * 0.18,
      );
      c.rotate(t * 0.05);
      for (let k = 17; k >= 0; k--) {
        const n = nv(k) + tranco(t, k / 18),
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
      c.translate(
        W / 2 + (mao.x - W / 2) * mao.perto * 0.18,
        H / 2 + (mao.y - H / 2) * mao.perto * 0.18,
      );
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
      const R = 88 + s * 42 + tranco(t, 0) * 60;
      for (i = 0; i < 10; i++) {
        a = -Math.PI / 2 + (i * Math.PI) / 5;
        const z = i % 2 ? R * 0.42 : R;
        c.lineTo(Math.cos(a + tranco(t, 0)) * z, Math.sin(a + tranco(t, 0)) * z);
      }
      c.fill();
      c.restore();
    },
    espectro: (t: number) => {
      const l = W / 32;
      for (let i = 0; i < 32; i++) {
        const d = ((i + 0.5) * l - mao.x) / (W * 0.09);
        const perto = Math.exp(-d * d) * mao.perto * 0.22;
        const h =
            Math.min(
              1,
              nv(i) + perto + tranco(t, Math.abs((i + 0.5) * l - (pulsos[0]?.x ?? 0)) / W),
            ) *
            H *
            0.72,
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
  /* faíscas do toque, por cima de qualquer animação */
  let faiscas: { x: number; y: number; vx: number; vy: number; v: number; k: number }[] = [];
  function rastro(q: Quadro) {
    for (const p of q.novos)
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * 6.283;
        const f = 60 + Math.random() * 260;
        faiscas.push({ x: p.x, y: p.y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, v: 1, k: i });
      }
    faiscas = faiscas.filter((f) => f.v > 0.03).slice(-110);
    if (!faiscas.length) return;
    somar(q);
    for (const f of faiscas) {
      f.x += f.vx * q.dt;
      f.y += f.vy * q.dt;
      f.vx *= 0.96;
      f.vy = f.vy * 0.96 + 90 * q.dt;
      f.v -= q.dt * 1.1;
      luz(q, f.x, f.y, 4 + f.v * 7, cor(f.k % 3 ? 2 : 3), f.v);
    }
    c.globalCompositeOperation = "source-over";
  }

  const feitas: Partial<Record<Nova, Desenho>> = {};
  const ehNova = (e: Classica | Nova): e is Nova => e in NOVAS;
  let antes = "";
  let surge = 1;
  let forca = 0;
  let batida = 0;
  function passo(agora: number) {
    if (!vivo) return;
    requestAnimationFrame(passo);
    if (agora - ult < (forte ? 14 : 32)) return;
    const dt = Math.min(0.06, (agora - ult) / 1000);
    ult = agora;
    if (document.hidden) return;
    medida();
    paleta = cores();
    const t = (Date.now() - t0) / 1000;
    medir(t, dt);
    const grave = media(0, 5);
    batida = grave > forca * 1.22 + 0.04 && batida < 0.45 ? 1 : batida * Math.pow(0.03, dt);
    forca += (grave - forca) * Math.min(1, dt * 3);
    const suave = 1 - Math.pow(0.001, dt);
    mao.x += (alvo.x - mao.x) * suave;
    mao.y += (alvo.y - mao.y) * suave;
    mao.perto += (alvo.perto - mao.perto) * suave * 0.6;
    pulsos = pulsos.filter((p) => t - p.t < 2);
    const pedido = estilo();
    const atual =
      pedido === "rodizio"
        ? (RODIZIO[Math.floor(t / (demo ? 5 : 30)) % RODIZIO.length] ?? "rio")
        : pedido;
    if (atual !== antes) {
      if (antes) surge = 0;
      antes = atual;
    }
    surge = Math.min(1, surge + dt * 2);
    const q: Quadro = {
      c,
      W,
      H,
      t,
      dt,
      nv,
      grave,
      medio: media(6, 16),
      agudo: media(18, 31),
      batida,
      cor,
      claro: parseInt(cor(0).slice(1, 3), 16) > 150,
      mao,
      pulsos,
      novos,
      calmo: parado(),
    };
    c.setTransform(nitidez, 0, 0, nitidez, 0, 0);
    c.globalAlpha = 1;
    c.fillStyle = cor(0);
    c.fillRect(0, 0, W, H);
    if (ehNova(atual)) (feitas[atual] ??= NOVAS[atual]())(q);
    else D[atual](t);
    rastro(q);
    if (surge < 1) {
      c.globalAlpha = 1 - surge;
      c.fillStyle = cor(0);
      c.fillRect(0, 0, W, H);
    }
    c.globalAlpha = 1;
    novos = [];
  }
  requestAnimationFrame(passo);
  return () => {
    vivo = false;
    window.clearTimeout(sai);
    window.removeEventListener("pointermove", mover);
    window.removeEventListener("pointerdown", tocar);
    window.removeEventListener("pointerup", soltar);
    window.removeEventListener("pointercancel", soltar);
    window.removeEventListener("keydown", tecla);
  };
}
