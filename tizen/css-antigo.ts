/* Traduz o CSS do player para o navegador das TVs de 2019. O que não dá para traduzir continua como está:
   o navegador antigo ignora e o novo usa. */
import type { Declaration, Plugin, Rule } from "postcss";

const hex = (c: string): [number, number, number] | null => {
  const m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const s = m[1]!.length === 3 ? [...m[1]!].map((x) => x + x).join("") : m[1]!;
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as [number, number, number];
};
const MISTURA =
  /color-mix\(\s*in srgb,\s*(var\(--[\w-]+\))\s+([\d.]+)%,\s*(var\(--[\w-]+\)|#[\da-f]{3,6}|transparent)\s*\)/gi;

/** color-mix() vira uma cor pronta em cada tema. */
export function misturasPorTema(): Plugin {
  const misturas = new Map<string, { a: string; p: number; b: string }>();
  return {
    postcssPlugin: "misturas-por-tema",
    OnceExit(raiz) {
      raiz.walkDecls((d) => {
        d.value = d.value.replace(MISTURA, (_, a: string, p: string, b: string) => {
          const nome = `--m-${[a, p, b]
            .join("-")
            .replace(/var\(--|\)|#/g, "")
            .replace(/\./g, "_")}`;
          misturas.set(nome, { a, p: +p / 100, b });
          return `var(${nome})`;
        });
        if (d.value.includes("color-mix("))
          throw d.error("color-mix() que a TV de 2019 não entende");
      });
      const temas: { r: Rule; v: Map<string, string> }[] = [];
      raiz.walkRules(/^\[data-skin/, (r) => {
        const v = new Map<string, string>();
        r.walkDecls(/^--/, (d) => void v.set(`var(${d.prop})`, d.value));
        if (v.has("var(--ac)")) temas.push({ r, v });
      });
      const base = temas[0]?.v;
      for (const { r, v } of temas)
        for (const [nome, { a, p, b }] of misturas) {
          const cor = (x: string) => hex(v.get(x) ?? base?.get(x) ?? x);
          const A = cor(a);
          const B = b === "transparent" ? null : cor(b);
          if (!A || (b !== "transparent" && !B)) throw r.error(`cor de ${nome} não está em #hex`);
          r.append({
            prop: nome,
            value: B
              ? `rgb(${A.map((x, i) => Math.round(x * p + B[i]! * (1 - p))).join(",")})`
              : `rgba(${A.join(",")},${p})`,
          });
        }
    },
  };
}

/** Foco, atalhos de seletor, espaços de grade e proporção das capas. */
export function paraTvAntiga(): Plugin {
  return {
    postcssPlugin: "para-tv-antiga",
    Rule(r) {
      if (r.selector.includes(":focus-visible"))
        r.selector = r.selector.replace(/:focus-visible/g, ":focus"); // no controle remoto o foco sempre aparece
      if (r.selector.startsWith(":where(#tv button")) r.selector = "button, a";
    },
    Declaration(d: Declaration) {
      /* o contorno antigo é sempre quadrado; a sombra acompanha os cantos do botão */
      const contorno = d.prop === "outline" && /^(\S+) solid (.+)$/.exec(d.value);
      if (contorno) {
        d.cloneBefore({ prop: "box-shadow", value: `0 0 0 ${contorno[1]} ${contorno[2]}` });
        d.value = "0";
      }
      const antes = d.prev();
      if (d.prop === "gap" && !(antes?.type === "decl" && antes.prop === "grid-gap"))
        d.cloneBefore({ prop: "grid-gap" });
    },
  };
}
