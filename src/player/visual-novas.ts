/* Animações que reagem ao som e à mão: Galáxia, Aurora, Vaga-lumes, Chuva, Túnel e Relevo. */

export interface Pulso {
  x: number;
  y: number;
  t: number;
}
/** O que cada quadro oferece ao desenho. Ponteiro e pulsos usam as mesmas medidas da tela. */
export interface Quadro {
  c: CanvasRenderingContext2D;
  W: number;
  H: number;
  t: number;
  dt: number;
  /** nível de 0 a 1 em cada uma das 32 faixas, do grave ao agudo */
  nv: (i: number) => number;
  grave: number;
  medio: number;
  agudo: number;
  /** 1 no instante da batida, caindo até 0 */
  batida: number;
  cor: (i: number) => string;
  claro: boolean;
  /** ponteiro suavizado; `perto` vai de 0 (longe) a 1 (sobre a animação) */
  mao: { x: number; y: number; perto: number };
  pulsos: Pulso[];
  /** pulsos criados neste quadro */
  novos: Pulso[];
  calmo: boolean;
}
export type Nova = "galaxia" | "aurora" | "vagalumes" | "chuva" | "tunel" | "relevo";
export type Desenho = (q: Quadro) => void;

const VOLTA = Math.PI * 2;
const sorte = (a = 0, b = 1) => a + Math.random() * (b - a);

/* Brilhos prontos, um por cor: carimbar imagem custa bem menos que criar degradês a cada ponto. */
const brilhos = new Map<string, HTMLCanvasElement>();
function brilho(cor: string) {
  let s = brilhos.get(cor);
  if (!s) {
    s = document.createElement("canvas");
    s.width = s.height = 64;
    const x = s.getContext("2d");
    if (x) {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, cor);
      g.addColorStop(0.22, cor + "b0");
      g.addColorStop(0.55, cor + "2c");
      g.addColorStop(1, cor + "00");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    }
    brilhos.set(cor, s);
  }
  return s;
}
export function luz(q: Quadro, x: number, y: number, r: number, cor: string, a: number) {
  if (a <= 0.01 || r <= 0) return;
  q.c.globalAlpha = Math.min(1, a);
  q.c.drawImage(brilho(cor), x - r, y - r, r * 2, r * 2);
}
/* Sobre fundo claro a luz somada some; ali a tinta escurece. */
export const somar = (q: Quadro) => {
  q.c.globalCompositeOperation = q.claro ? "multiply" : "lighter";
};
const normal = (q: Quadro) => {
  q.c.globalCompositeOperation = "source-over";
  q.c.globalAlpha = 1;
};

function galaxia(): Desenho {
  const N = 760;
  const e = Array.from({ length: N }, (_, i) => {
    const raio = Math.pow(sorte(), 0.62);
    return {
      raio,
      ang: (i % 3) * (VOLTA / 3) + raio * 4.6 + (sorte() + sorte() - 1) * 0.62,
      alt: (sorte() - 0.5) * 0.12 * (1.3 - raio),
      tam: sorte(1.6, 4.6),
      faixa: Math.floor((1 - raio) * 6 + raio * 26),
      cor: sorte() < 0.62 ? 2 : 3,
      fora: 0,
    };
  });
  let giro = 0;
  let inclina = 0.5;
  let vira = 0;
  return (q) => {
    const { c, W, H } = q;
    giro += q.dt * (0.09 + q.grave * 0.3);
    const px = (q.mao.x / W - 0.5) * q.mao.perto;
    const py = (q.mao.y / H - 0.5) * q.mao.perto;
    inclina += (0.46 + py * 0.75 - inclina) * 0.05;
    vira += (px * 0.7 + Math.sin(q.t * 0.12) * 0.12 - vira) * 0.05;
    const R = Math.max(W * 0.5, H * 0.62) * (1 + q.batida * 0.05);
    const cx = W / 2;
    const cy = H * 0.48;
    if (q.novos.length) for (const s of e) s.fora += sorte(0.12, 0.42) * (1.15 - s.raio * 0.6);
    somar(q);
    luz(q, cx, cy, R * (0.34 + q.grave * 0.22), q.cor(2), 0.6);
    luz(q, cx, cy, R * 0.75, q.cor(3), 0.16 + q.medio * 0.25);
    const cv = Math.cos(vira);
    const sv = Math.sin(vira);
    for (const s of e) {
      s.fora *= 0.965;
      const a = s.ang + giro * (1.5 - s.raio * 0.8);
      const raio = (s.raio + s.fora) * R;
      const x = Math.cos(a) * raio;
      const z = Math.sin(a) * raio;
      const n = q.nv(Math.min(31, s.faixa));
      const y = z * inclina + (s.alt * R - n * 34 * (1 - s.raio * 0.5)) * (1 - inclina * 0.6);
      const prof = 1 + z / (R * 3.2);
      luz(
        q,
        cx + (x * cv - y * sv) * prof,
        cy + (x * sv + y * cv) * prof,
        (s.tam + n * 5.5) * prof * 1.9,
        q.cor(s.cor),
        0.4 + n * 0.8 + s.fora,
      );
    }
    normal(q);
    for (const p of q.pulsos) {
      const k = (q.t - p.t) / 1.4;
      if (k > 1) continue;
      c.globalAlpha = (1 - k) * 0.5;
      c.strokeStyle = q.cor(2);
      c.lineWidth = 2 + (1 - k) * 5;
      c.beginPath();
      c.ellipse(cx, cy, R * k, R * k * Math.abs(inclina) + 1, vira, 0, VOLTA);
      c.stroke();
    }
  };
}

function aurora(): Desenho {
  const estrelas = Array.from({ length: 90 }, () => [sorte(), sorte(0, 0.75), sorte(0.6, 1.9)]);
  return (q) => {
    const { c, W, H, t } = q;
    c.fillStyle = q.cor(3);
    estrelas.forEach(([x = 0, y = 0, r = 1], i) => {
      c.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.8 + i * 1.9)) * (0.5 + q.agudo);
      c.fillRect(x * W, y * H, r, r);
    });
    somar(q);
    const passo = 8;
    for (let k = 0; k < 4; k++) {
      const s = c.createLinearGradient(0, H * 0.05, 0, H * 0.86);
      const a = q.cor(k % 2 ? 3 : 2);
      const b = q.cor(k % 2 ? 2 : 3);
      s.addColorStop(0, a + "00");
      s.addColorStop(0.5, a + "66");
      s.addColorStop(0.86, b + "cc");
      s.addColorStop(1, b + "00");
      c.fillStyle = s;
      for (let x = -passo; x <= W; x += passo) {
        const u = x / W;
        const n = q.nv(Math.floor(Math.abs(Math.sin(u * 2.4 + k * 1.3 + t * 0.05)) * 25) + k);
        let y =
          H * (0.56 + k * 0.05) +
          Math.sin(u * 5 + t * (0.34 + k * 0.07) + k * 2.1) * H * 0.1 +
          Math.sin(u * 11 - t * 0.5 + k) * H * 0.035;
        /* a mão abre a cortina */
        const d = (x - q.mao.x) / (W * 0.13);
        y += (q.mao.y - y) * Math.exp(-d * d) * 0.55 * q.mao.perto;
        for (const p of q.pulsos) {
          const f = q.t - p.t;
          const g = (Math.abs(x - p.x) - f * W * 0.45) / (W * 0.05);
          y -= Math.exp(-g * g) * Math.max(0, 1 - f / 1.8) * H * 0.16;
        }
        const alto =
          H * (0.2 + n * 0.42 + q.batida * 0.05) * (0.8 + 0.3 * Math.sin(u * 23 + t + k));
        const cai = H * 0.05;
        c.globalAlpha =
          (0.13 + n * 0.5) * (0.62 + 0.38 * Math.sin(x * 0.11 + t * 1.3 + k * 4)) + 0.04;
        c.setTransform(
          c
            .getTransform()
            .translate(0, y - alto)
            .scale(1, (alto + cai) / (H * 0.86)),
        );
        c.fillRect(x, 0, passo + 0.6, H * 0.86);
        c.setTransform(
          c
            .getTransform()
            .scale(1, (H * 0.86) / (alto + cai))
            .translate(0, alto - y),
        );
      }
    }
    normal(q);
    mata(q, 0.9);
  };
}

/* silhueta da floresta, com palmeiras; o vento acompanha o som */
const copas = Array.from({ length: 60 }, (_, i) => Math.abs(Math.sin(i * 91.7 + 2.3) * 9137.7) % 1);
function mata(q: Quadro, base: number, forte = 1) {
  const { c, W, H } = q;
  c.globalAlpha = forte;
  c.fillStyle = q.claro ? q.cor(1) : q.cor(0);
  c.beginPath();
  c.moveTo(0, H);
  for (let i = 0; i <= 48; i++) {
    const x = (i / 48) * W;
    c.lineTo(x, H * base - (copas[i % 60] ?? 0) * H * 0.045 - Math.sin(i * 0.5) * H * 0.012);
  }
  c.lineTo(W, H);
  c.fill();
  c.strokeStyle = c.fillStyle;
  c.lineCap = "round";
  for (let p = 0; p < 7; p++) {
    const s = copas[p + 7] ?? 0.5;
    const x = W * ((p + 0.25 + s * 0.6) / 7);
    const alto = H * (0.13 + s * 0.15);
    const vento = Math.sin(q.t * 0.9 + p) * (5 + q.grave * 14);
    const topo = H * base - alto;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, H);
    c.quadraticCurveTo(x, topo + alto * 0.4, x + vento, topo);
    c.stroke();
    for (let f = 0; f < 9; f++) {
      const a = -Math.PI * (1.08 - (f / 8) * 1.16) + vento * 0.006 + (copas[f + p] ?? 0.5) * 0.14;
      const l = H * (0.085 + s * 0.045) * (0.85 + (copas[f * 3 + p] ?? 0.5) * 0.3);
      const px = x + vento;
      const lado = Math.cos(a);
      const mx = px + lado * l * 0.62;
      const my = topo + Math.sin(a) * l * 0.62;
      const fx = px + lado * l * 1.12 + vento * 0.4;
      const fy = topo + Math.sin(a) * l * 0.6 + Math.abs(lado) * l * 0.62;
      c.beginPath();
      c.moveTo(px, topo);
      c.quadraticCurveTo(mx, my - l * 0.12, fx, fy);
      c.quadraticCurveTo(mx - lado * l * 0.05, my + l * 0.16, px, topo);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}

function vagalumes(): Desenho {
  const v = Array.from({ length: 110 }, (_, i) => ({
    x: sorte(),
    y: sorte(0.15, 0.95),
    vx: 0,
    vy: 0,
    fase: sorte(0, VOLTA),
    faixa: i % 30,
    tam: sorte(7, 17),
    cor: i % 4 ? 2 : 3,
  }));
  return (q) => {
    const { c, W, H, t } = q;
    const lua = Math.min(W, H) * 0.1;
    somar(q);
    luz(q, W * 0.78, H * 0.22, lua * (2.6 + q.grave * 1.4), q.cor(3), 0.45);
    normal(q);
    c.globalAlpha = 0.95;
    const face = c.createRadialGradient(
      W * 0.78 - lua * 0.35,
      H * 0.22 - lua * 0.35,
      lua * 0.1,
      W * 0.78,
      H * 0.22,
      lua,
    );
    face.addColorStop(0, "#fff6e2");
    face.addColorStop(0.6, "#f3dcc4");
    face.addColorStop(1, q.cor(3));
    c.fillStyle = face;
    c.beginPath();
    c.arc(W * 0.78, H * 0.22, lua, 0, VOLTA);
    c.fill();
    somar(q);
    luz(q, W * 0.5, H * 0.86, W * 0.72, q.cor(1), 0.95);
    luz(q, W * 0.72, H * 0.8, W * 0.4, q.cor(3), 0.14 + q.medio * 0.2);
    normal(q);
    mata(q, 0.8, 0.6);
    somar(q);
    for (const m of v) {
      const x = m.x * W;
      const y = m.y * H;
      let ax = Math.cos(t * 0.5 + m.fase * 3) * 16;
      let ay = Math.sin(t * 0.7 + m.fase * 5) * 14;
      /* vão até a mão e ficam rodando em volta dela */
      const dx = q.mao.x - x;
      const dy = q.mao.y - y;
      const d = Math.hypot(dx, dy) + 1;
      if (d < W * 0.42) {
        const f = (q.mao.perto * 130 * (d > 60 ? 1 : -0.6)) / Math.sqrt(d / 40 + 1);
        ax += (dx / d) * f - (dy / d) * f * 0.8;
        ay += (dy / d) * f + (dx / d) * f * 0.8;
      }
      for (const p of q.novos) {
        const px = x - p.x;
        const py = y - p.y;
        const pd = Math.hypot(px, py) + 12;
        const f = 26000 / (pd + 40);
        m.vx += (px / pd) * f;
        m.vy += (py / pd) * f;
      }
      m.vx = (m.vx + ax * q.dt * 6) * 0.955;
      m.vy = (m.vy + ay * q.dt * 6) * 0.955;
      m.x += (m.vx * q.dt) / W;
      m.y += (m.vy * q.dt) / H;
      if (m.x < -0.03) m.x = 1.03;
      if (m.x > 1.03) m.x = -0.03;
      if (m.y < 0.04) m.vy += 14;
      if (m.y > 0.98) m.vy -= 14;
      m.y = Math.min(1.05, Math.max(-0.05, m.y));
      const n = q.nv(m.faixa);
      const pisca = Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + m.fase * 2), 2);
      const a = 0.16 + pisca * 0.5 + n * 0.7;
      luz(q, m.x * W, m.y * H, m.tam * (0.9 + n * 1.5), q.cor(m.cor), a);
      luz(q, m.x * W, m.y * H, 3.4 + n * 2, q.claro ? q.cor(m.cor) : "#ffffff", a);
    }
    normal(q);
    mata(q, 0.93);
  };
}

function chuva(): Desenho {
  const gotas = Array.from({ length: 130 }, () => ({
    x: sorte(-0.1, 1.1),
    y: sorte(-1, 1),
    z: sorte(0.35, 1),
  }));
  let aneis: { x: number; y: number; t: number; f: number }[] = [];
  let clarao = 0;
  let raio: [number, number][] = [];
  return (q) => {
    const { c, W, H, t } = q;
    const agua = H * 0.62;
    if (!q.calmo && q.batida > 0.97 && q.grave > 0.45 && clarao < 0.02 && sorte() < 0.3) {
      clarao = 0.5;
      let x = W * sorte(0.15, 0.85);
      raio = [[x, -5]];
      for (let y = 0; y < agua * 0.82; y += H * 0.05) raio.push([(x += sorte(-26, 26)), y]);
    }
    clarao *= 0.93;
    somar(q);
    luz(q, W * 0.5, agua, W * 0.6, q.cor(1), 0.55 + q.medio * 0.4);
    luz(q, W * 0.5, agua * 0.98, W * 0.34, q.cor(2), 0.1 + q.grave * 0.4);
    normal(q);
    if (clarao > 0.02) {
      c.globalAlpha = clarao;
      c.strokeStyle = q.cor(3);
      c.lineWidth = 3;
      c.beginPath();
      raio.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    }
    c.save();
    c.beginPath();
    c.rect(0, 0, W, agua + 1);
    c.clip();
    c.translate(0, agua - H * 0.93);
    mata(q, 0.9);
    c.restore();
    /* reflexo do som na água */
    for (let i = 0; i < 26; i++) {
      const k = i / 26;
      const y = agua + Math.pow(k, 1.6) * (H - agua);
      const n = q.nv(i);
      const l = W * (0.08 + n * 0.5) * (0.4 + k);
      const x = W / 2 + Math.sin(t * 1.4 + i * 1.1) * (8 + k * 26);
      c.globalAlpha = 0.12 + n * 0.6;
      c.fillStyle = i % 3 ? q.cor(2) : q.cor(3);
      c.fillRect(x - l / 2, y, l, 1.5 + k * 4);
    }
    const vento = (q.mao.x / W - 0.5) * q.mao.perto * 0.5 + 0.06;
    c.strokeStyle = q.cor(3);
    for (const g of gotas) {
      const cai = q.dt * (1.1 + g.z * 0.9) * (0.75 + q.medio);
      g.y += cai;
      g.x += vento * cai;
      const chao = (agua + (g.z - 0.35) * (H - agua) * 1.45) / H;
      if (g.y > chao) {
        if (aneis.length < 90)
          aneis.push({ x: g.x * W, y: g.y * H, t, f: 0.35 + g.z * 0.6 + q.batida * 0.4 });
        g.y = sorte(-0.4, 0);
        g.x = sorte(-0.2, 1.2);
      }
      const l = H * 0.055 * g.z * (1 + q.medio);
      c.globalAlpha = 0.15 + g.z * 0.4;
      c.lineWidth = g.z * 1.8;
      c.beginPath();
      c.moveTo(g.x * W, g.y * H);
      c.lineTo(g.x * W - vento * l, g.y * H - l);
      c.stroke();
    }
    for (const p of q.novos)
      for (let i = 0; i < 4; i++)
        aneis.push({ x: p.x, y: Math.max(agua + 12, p.y), t: t + i * 0.16, f: 4.2 - i * 0.6 });
    aneis = aneis.filter((a) => t - a.t < 1 + a.f * 0.35);
    for (const a of aneis) {
      const k = (t - a.t) / (1 + a.f * 0.35);
      if (k < 0) continue;
      c.globalAlpha = (1 - k) * 0.75;
      c.strokeStyle = a.f > 2 ? q.cor(2) : q.cor(3);
      c.lineWidth = 1 + (1 - k) * a.f * 0.7;
      c.beginPath();
      c.ellipse(a.x, a.y, 4 + k * 52 * a.f, 1.5 + k * 15 * a.f, 0, 0, VOLTA);
      c.stroke();
    }
    c.globalAlpha = 1;
  };
}

function tunel(): Desenho {
  const N = 26;
  const LADOS = 90;
  let anda = 0;
  let mx = 0;
  let my = 0;
  let empurra = 0;
  const faiscas = Array.from({ length: 80 }, () => ({
    a: sorte(0, VOLTA),
    z: sorte(),
    r: sorte(0.5, 1),
  }));
  return (q) => {
    const { c, W, H, t } = q;
    if (q.novos.length) empurra = 1;
    empurra *= 0.95;
    const vel = q.dt * (0.09 + q.grave * 0.22 + empurra * 0.75);
    anda += vel;
    mx += ((q.mao.x - W / 2) * q.mao.perto + Math.sin(t * 0.4) * W * 0.06 - mx) * 0.05;
    my += ((q.mao.y - H / 2) * q.mao.perto + Math.cos(t * 0.33) * H * 0.07 - my) * 0.05;
    const R = Math.max(W, H) * 0.62;
    const lugar = (z: number) => {
      const p = 0.055 / (z + 0.05);
      return { p, x: W / 2 + mx * (1 - p) * 0.8, y: H / 2 + my * (1 - p) * 0.8 };
    };
    somar(q);
    const f = lugar(1);
    luz(q, f.x, f.y, Math.min(W, H) * (0.2 + q.grave * 0.3 + empurra * 0.2), q.cor(2), 0.85);
    for (let k = N - 1; k >= 0; k--) {
      const z = (k + 1 - ((anda * N) % 1)) / N;
      const { p, x, y } = lugar(z);
      const id = k + Math.floor(anda * N);
      const n = q.nv((k * 5) % 30);
      c.globalAlpha = Math.min(1, (1 - z) * 0.9 + 0.08) * (0.35 + n * 0.9);
      c.strokeStyle = q.cor(id % 4 === 0 ? 2 : id % 2 ? 1 : 3);
      c.lineWidth = 1 + p * (6 + n * 16);
      c.beginPath();
      for (let i = 0; i <= LADOS; i++) {
        const u = i / LADOS;
        const a = u * VOLTA + id * 0.05 + t * 0.06;
        const v = Math.abs(u - 0.5) * 2 * 9;
        const b = Math.floor(v);
        const m = (1 - Math.cos((v - b) * Math.PI)) / 2;
        const som = q.nv(b * 3) * (1 - m) + q.nv(b * 3 + 3) * m;
        const r = R * p * (1 - som * 0.38 - q.batida * 0.04);
        const xx = x + Math.cos(a) * r;
        const yy = y + Math.sin(a) * r;
        if (i) c.lineTo(xx, yy);
        else c.moveTo(xx, yy);
      }
      c.stroke();
    }
    for (const s of faiscas) {
      s.z -= vel * 1.3;
      if (s.z < 0.01) {
        s.z = 1;
        s.a = sorte(0, VOLTA);
      }
      const { p, x, y } = lugar(s.z);
      const r = R * p * s.r * 0.75;
      luz(
        q,
        x + Math.cos(s.a) * r,
        y + Math.sin(s.a) * r,
        2 + p * 16,
        q.cor(s.r > 0.75 ? 2 : 3),
        (1 - s.z) * (0.5 + q.agudo),
      );
    }
    normal(q);
  };
}

function relevo(): Desenho {
  const COL = 44;
  const LIN = 26;
  const alt: number[][] = Array.from({ length: LIN }, () => new Array<number>(COL + 1).fill(0));
  let anda = 0;
  let camx = 0;
  let camy = 0;
  return (q) => {
    const { c, W, H, t } = q;
    anda += q.dt * (3.4 + q.grave * 2.5);
    while (anda >= 1) {
      anda -= 1;
      alt.pop();
      alt.unshift(
        Array.from({ length: COL + 1 }, (_, i) => {
          const u = Math.abs(i / COL - 0.5) * 2;
          return q.nv(Math.floor(u * 28)) * (0.35 + u * 1.1) + 0.05 * Math.sin(i * 1.7 + t * 3);
        }),
      );
    }
    camx += ((q.mao.x / W - 0.5) * q.mao.perto - camx) * 0.06;
    camy += ((q.mao.y / H - 0.5) * q.mao.perto - camy) * 0.06;
    const hor = H * (0.46 - camy * 0.22);
    const sol = Math.min(W, H) * (0.2 + q.grave * 0.05);
    const sx = W * (0.5 - camx * 0.12);
    somar(q);
    luz(q, sx, hor - sol * 0.35, sol * (2.4 + q.batida * 0.5), q.cor(2), 0.4);
    normal(q);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, hor);
    c.clip();
    const g = c.createLinearGradient(0, hor - sol * 1.4, 0, hor);
    g.addColorStop(0, q.cor(2));
    g.addColorStop(1, q.cor(3));
    c.fillStyle = g;
    c.beginPath();
    c.arc(sx, hor - sol * 0.35, sol, 0, VOLTA);
    c.fill();
    c.fillStyle = q.cor(0);
    for (let i = 0; i < 6; i++) c.fillRect(0, hor - sol * 0.09 - i * sol * 0.17, W, 7 - i);
    c.restore();
    const ponto = (l: number, i: number): [number, number] => {
      const k = (l + anda) / LIN;
      const p = Math.pow(k, 2.1) + 0.012;
      const x = W / 2 + (i / COL - 0.5 - camx * 0.35) * W * (0.75 + p * 3.1);
      const chao = hor + p * (H * 1.08 - hor);
      let a = (alt[l]?.[i] ?? 0) * H * 0.5 * (0.1 + p);
      for (const m of q.pulsos) {
        const f = q.t - m.t;
        const d = (Math.hypot(x - m.x, (chao - Math.max(hor, m.y)) * 2) - f * W * 0.5) / (W * 0.07);
        a += Math.exp(-d * d) * Math.max(0, 1 - f / 1.8) * H * 0.2 * (0.25 + p);
      }
      return [x, chao - a];
    };
    let atras: [number, number][] = [];
    for (let l = 0; l < LIN; l++) {
      const k = (l + anda) / LIN;
      const pts = Array.from({ length: COL + 1 }, (_, i) => ponto(l, i));
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.lineTo(W * 2, H * 1.2);
      c.lineTo(-W, H * 1.2);
      c.globalAlpha = 1;
      c.fillStyle = q.cor(0);
      c.fill();
      c.globalAlpha = 0.18 * k;
      c.fillStyle = q.cor(1);
      c.fill();
      c.globalAlpha = 0.2 + k * 0.8;
      c.strokeStyle = l % 2 ? q.cor(3) : q.cor(2);
      c.lineWidth = 0.8 + k * 2.4;
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
      if (atras.length) {
        c.globalAlpha = k * 0.4;
        c.lineWidth = 0.6 + k;
        c.beginPath();
        for (let i = 0; i <= COL; i += 2) {
          const a = atras[i];
          const b = pts[i];
          if (!a || !b) continue;
          c.moveTo(a[0], a[1]);
          c.lineTo(b[0], b[1]);
        }
        c.stroke();
      }
      atras = pts;
    }
    c.globalAlpha = 1;
  };
}

export const NOVAS: Record<Nova, () => Desenho> = {
  galaxia,
  aurora,
  vagalumes,
  chuva,
  tunel,
  relevo,
};
