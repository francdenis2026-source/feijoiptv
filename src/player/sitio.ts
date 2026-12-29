/** Endereço do site publicado. Dentro do aplicativo da TV os arquivos são locais, então o que só o
    site oferece (guia de programação, clipes) precisa do endereço completo. */
export const SITIO = location.protocol.startsWith("http") ? "" : "https://feijoiptv.lovable.app";
/** Imagem do catálogo: as nossas começam com "/" e moram no site. */
export const imagem = (u?: string) => (u?.startsWith("/") ? SITIO + u : u);
