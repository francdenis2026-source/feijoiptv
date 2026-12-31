/** Endereço do site publicado. Dentro do aplicativo da TV os arquivos são locais, então o que só o
    site oferece (guia de programação, clipes) precisa do endereço completo. */
export const SITIO = location.protocol.startsWith("http") ? "" : "https://feijoflix.lovable.app";
/** Imagem do catálogo: as nossas começam com "/" e moram no site. */
export const imagem = (u?: string) => (u?.startsWith("/") ? SITIO + u : u);

/** Endereço para mandar a outras pessoas: o programa do Windows roda em localhost. */
export const PUBLICO =
  location.hostname === "localhost" ? "https://feijoflix.lovable.app" : location.origin;

/** Sinais que o site repassa e o aplicativo Android abre direto da emissora (android/web/entrada.tsx). */
export const DIRETOS: Record<string, string> = {};
