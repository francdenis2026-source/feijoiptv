/* SHA-256 em JS puro: TVs antigas e páginas http não têm crypto.subtle.
   As constantes são fixas de propósito: calculá-las dava resultado errado em alguns Androids. */
const H0 = [
  1779033703, -1150833019, 1013904242, -1521486534, 1359893119, -1694144372, 528734635, 1541459225,
];
const K = [
  1116352408, 1899447441, -1245643825, -373957723, 961987163, 1508970993, -1841331548, -1424204075,
  -670586216, 310598401, 607225278, 1426881987, 1925078388, -2132889090, -1680079193, -1046744716,
  -459576895, -272742522, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986,
  -1740746414, -1473132947, -1341970488, -1084653625, -958395405, -710438585, 113926993, 338241895,
  666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, -2117940946, -1838011259,
  -1564481375, -1474664885, -1035236496, -949202525, -778901479, -694614492, -200395387, 275423344,
  430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779,
  1955562222, 2024104815, -2067236844, -1933114872, -1866530822, -1538233109, -1090935817,
  -965641998,
];

/* Soma em metades de 16 bits: nunca passa de 32 bits, então não depende de como o motor arredonda. */
function som(...n: number[]) {
  let l = 0;
  let h = 0;
  for (const x of n) {
    l += x & 65535;
    h += x >>> 16;
  }
  return (((h + (l >>> 16)) & 65535) << 16) | (l & 65535);
}
const g = (x: number, k: number) => (x >>> k) | (x << (32 - k));

export function sha256(texto: string) {
  const s = unescape(encodeURIComponent(texto));
  const l = s.length;
  const t = (((l + 8) >> 6) + 1) * 16;
  const b = new Int32Array(t);
  for (let i = 0; i < l; i++) b[i >> 2]! |= s.charCodeAt(i) << (24 - (i % 4) * 8);
  b[l >> 2]! |= 0x80 << (24 - (l % 4) * 8);
  b[t - 1] = l * 8;
  const h = H0.slice();
  const w = new Int32Array(64);
  for (let o = 0; o < t; o += 16) {
    let a = h.slice();
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = b[o + i]!;
      else {
        const x = w[i - 15]!;
        const y = w[i - 2]!;
        w[i] = som(
          w[i - 16]!,
          w[i - 7]!,
          g(x, 7) ^ g(x, 18) ^ (x >>> 3),
          g(y, 17) ^ g(y, 19) ^ (y >>> 10),
        );
      }
      const [a0, a1, a2, a3, e, a5, a6, a7] = a as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      const t1 = som(a7, g(e, 6) ^ g(e, 11) ^ g(e, 25), (e & a5) ^ (~e & a6), K[i]!, w[i]!);
      const t2 = som(g(a0, 2) ^ g(a0, 13) ^ g(a0, 22), (a0 & a1) ^ (a0 & a2) ^ (a1 & a2));
      a = [som(t1, t2), a0, a1, a2, som(a3, t1), e, a5, a6];
    }
    for (let i = 0; i < 8; i++) h[i] = som(h[i]!, a[i]!);
  }
  return h.map((v) => ("00000000" + (v >>> 0).toString(16)).slice(-8)).join("");
}

/* O texto fixo faz parte dos códigos já entregues: mudar aqui invalida todos eles. */
export function embaralhar(codigo: string) {
  let h = "envira-feijo-acre:" + codigo;
  for (let i = 0; i < 300; i++) h = sha256(h);
  return h;
}
