/* Foco para controle remoto e teclado. Tudo que recebe foco tem a classe "f";
   data-trava segura as setas dentro de uma fileira ou lista. */
export type Direcao = "left" | "right" | "up" | "down";
const $ = (s: string, r: ParentNode = document) => r.querySelector<HTMLElement>(s);

export const camada = (): HTMLElement =>
  $("#dialogo") ??
  $("#lista") ??
  $(".folha") ??
  $("#ativar") ??
  $("#osd") ??
  $("#app") ??
  document.body;

function rolar(e: HTMLElement) {
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    const h = p.scrollWidth > p.clientWidth + 2;
    const v = p.scrollHeight > p.clientHeight + 2;
    if (!(h || v) || !p.classList.contains("rola")) continue;
    const a = e.getBoundingClientRect();
    const b = p.getBoundingClientRect();
    if (h) p.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
    /* o destaque é o começo da tela: com o foco nele, ela fica no topo e nada aparece cortado */
    if (v && e.closest(".heroi.grande")) p.scrollTop = 0;
    else if (v) p.scrollTop += a.top - b.top - (b.height - a.height) / 2;
  }
}
export function focar(e: HTMLElement | null | undefined) {
  if (!e) return;
  e.focus({ preventScroll: true });
  rolar(e);
}
export const focarPrimeiro = () => {
  const c = camada();
  focar($(".heroi.grande .bt", c) ?? $("[data-canal]", c) ?? $(".ativa.f", c) ?? $(".f", c));
};

export function mover(d: Direcao) {
  const c = camada();
  const a = document.activeElement as HTMLElement | null;
  const h = d === "left" || d === "right";
  if (!a || !c.contains(a) || !a.classList.contains("f")) return focarPrimeiro();
  const A = a.getBoundingClientRect();
  const tr = a.closest<HTMLElement>("[data-trava]");
  const lista = tr?.dataset["trava"] === "lista";
  /* recolhida, a barra de categorias é mais larga do que o pedaço que aparece */
  const naBarra = h && !!a.closest(".fina");
  let melhor: HTMLElement | null = null;
  let nota = 1e9;
  const varre = (raiz: ParentNode) =>
    raiz.querySelectorAll<HTMLElement>(".f").forEach((e) => {
      const B = e.getBoundingClientRect();
      if (e === a || !B.width || (e as HTMLButtonElement).disabled) return;
      let dist: number;
      let desv: number;
      if (h) {
        if (d === "right" ? B.left < (naBarra ? A.left + 9 : A.right - 4) : B.right > A.left + 4)
          return;
        dist = Math.abs(B.left - A.left);
        desv =
          Math.max(0, B.top - A.bottom, A.top - B.bottom) * 4 +
          Math.abs((B.top + B.bottom) / 2 - (A.top + A.bottom) / 2);
      } else {
        if (d === "down" ? B.top < A.bottom - 4 : B.bottom > A.top + 4) return;
        dist = Math.abs(B.top - A.top);
        desv =
          Math.max(0, B.left - A.right, A.left - B.right) * 1.5 +
          Math.abs((B.left + B.right) / 2 - (A.left + A.right) / 2) * 0.3;
      }
      const n = dist * (h ? 1 : 3) + desv;
      if (dist > 0 && n < nota) {
        nota = n;
        melhor = e;
      }
    });
  if (tr && (h || lista)) varre(tr);
  /* coluna de categorias e grade: para os lados troca de uma para a outra; para cima, sai pelas abas */
  const regiao = a.closest<HTMLElement>(".lateral, .miolo");
  if (regiao) {
    /* numa fileira, os lados não pulam para outra; antes do primeiro cartão vem a barra de categorias */
    const fileira = h && tr?.closest(".fileiras");
    /* a fileira de cima pode estar recolhida sob o destaque: ela vem antes dos botões dele */
    const corrida = !h && a.closest<HTMLElement>(".corrida");
    if (!melhor && corrida) varre(corrida);
    if (!melhor && !fileira && !naBarra) varre(regiao);
    if (!melhor && d === "left" && regiao.matches(".miolo")) melhor = $(".lateral .ativa.f", c);
    if (!melhor && !fileira) varre((h ? regiao.parentElement : $(".topo", c)) ?? c);
  } else if (!melhor) varre(c);
  const alvo = melhor as HTMLElement | null;
  if (!alvo) return;
  /* ao entrar num grupo de abas ou filtros, cai no que está aberto */
  const grupo = alvo.closest<HTMLElement>("[data-grupo]");
  const ativa = grupo && !grupo.contains(a) ? $(".ativa.f", grupo) : null;
  focar(ativa ?? alvo);
}
