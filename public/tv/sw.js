/* Aposenta o serviço da versão antiga, que morava em /tv/, e libera a memória dela. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    self.registration
      .unregister()
      .then(() => self.clients.matchAll({ type: "window" }))
      .then((l) => l.forEach((c) => c.navigate("/"))),
  );
});
