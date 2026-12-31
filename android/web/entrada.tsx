/* Entrada do aplicativo Android. O player e o painel são os mesmos do site. */
import "../../src/styles.css";
import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { DIRETOS, PUBLICO } from "../../src/player/sitio";

/* estas só transmitem em http: um site https não abre, o aplicativo abre */
DIRETOS["/som/difusora"] = "http://midia.ac.gov.br/difusora";
DIRETOS["/som/feijo"] = "http://midia.ac.gov.br/feijoam";

/* No site, /epg é montado pelo servidor. Aqui, pelo próprio aparelho. */
let leitor: Worker | undefined;
const daRede = window.fetch.bind(window);
window.fetch = (alvo, opcoes) => {
  /* o guia da Globo tem um pedido por canal, respondido pelo site */
  if (String(alvo).startsWith("/epg?")) return daRede(PUBLICO + String(alvo), opcoes);
  if (alvo !== "/epg") return daRede(alvo, opcoes);
  const w = (leitor ??= new Worker(new URL("./guia.ts", import.meta.url), { type: "module" }));
  return new Promise((pronto, falhou) => {
    w.addEventListener(
      "message",
      (e) => pronto(Response.json(e.data, { status: e.data ? 200 : 503 })),
      { once: true },
    );
    opcoes?.signal?.addEventListener("abort", () => falhou(new DOMException("", "AbortError")));
    w.postMessage(0);
  });
};

const Tela = location.pathname.startsWith("/painel")
  ? lazy(() => import("../../src/player/painel/Painel"))
  : lazy(() => import("../../src/player/App"));

createRoot(document.getElementById("raiz")!).render(
  <Suspense fallback={null}>
    <Tela />
  </Suspense>,
);
