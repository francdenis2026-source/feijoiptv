import { SITIO } from "./sitio";

/** Liga o serviço que abre o player sem internet. Só no site publicado. */
export function ligarOffline() {
  if (import.meta.env.DEV || SITIO || !("serviceWorker" in navigator)) return;
  void navigator.serviceWorker
    .register("/sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then((r) => {
      const guardar = performance
        .getEntriesByType("resource")
        .map((x) => x.name)
        .filter((u) => u.startsWith(location.origin + "/assets/"));
      r.active?.postMessage({ guardar });
    })
    .catch(() => {});
}
