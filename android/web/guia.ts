/* O guia tem mais de 10 MB de texto: lido aqui, fora da tela, para o aplicativo não travar. */
import { carregar } from "../../src/player/epg-fonte";

self.onmessage = () =>
  carregar().then(
    (g) => self.postMessage(g),
    () => self.postMessage(null),
  );
