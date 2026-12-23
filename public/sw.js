/* Abre o player mesmo sem internet. Os canais vêm sempre da rede. */
const CAIXA = "feijoflix-6";
const FIXOS = [
  "/",
  "/manifest.webmanifest",
  "/img/icone-192.png",
  "/img/fotos/envira.jpg",
  "/img/fotos/filmes.jpg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CAIXA)
      .then((c) => c.addAll(FIXOS))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((l) =>
        Promise.all(
          l
            .filter((n) => /^(iptvfeijo|feijoflix)/.test(n) && n !== CAIXA)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
/* A página avisa quais arquivos carregou antes de o serviço assumir. */
self.addEventListener("message", (e) => {
  if (Array.isArray(e.data?.guardar))
    e.waitUntil(
      caches
        .open(CAIXA)
        .then((c) =>
          Promise.all(
            e.data.guardar.map(async (u) => (await c.match(u)) || c.add(u).catch(() => {})),
          ),
        ),
    );
});
const guardar = (chave, r) => {
  if (r.ok && !r.redirected) {
    const copia = r.clone();
    caches.open(CAIXA).then((c) => c.put(chave, copia));
  }
  return r;
};
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/"))
    return;
  if (e.request.mode === "navigate") {
    const chave = u.pathname === "/painel" ? "/painel" : "/";
    e.respondWith(
      fetch(e.request)
        .then((r) => (u.pathname === chave ? guardar(chave, r) : r))
        .catch(async () => (await caches.match(chave)) || Response.error()),
    );
  } else if (/^\/(assets|img)\//.test(u.pathname)) {
    e.respondWith(
      caches.match(e.request).then((r) => r || fetch(e.request).then((n) => guardar(e.request, n))),
    );
  }
});
