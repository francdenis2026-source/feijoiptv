/* FeijoFlix para Windows: abre o site publicado em uma janela própria. */
const { app, BrowserWindow, Menu, shell } = require("electron");
const path = require("node:path");

const SITIO = "https://feijoiptv.lovable.app";
const doSitio = (u) => URL.canParse(u) && new URL(u).origin === SITIO;
const abrirFora = (u) => {
  if (/^(https:|mailto:)/i.test(u)) void shell.openExternal(u);
};
let janela = null;

function criar() {
  janela = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 360,
    minHeight: 480,
    show: false,
    backgroundColor: "#08090e",
    icon: path.join(__dirname, "icone.png"),
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  const w = janela.webContents;
  janela.once("ready-to-show", () => {
    janela.maximize();
    janela.show();
  });
  janela.on("closed", () => (janela = null));

  /* só o FeijoFlix abre nesta janela; WhatsApp, e-mail e outros sites vão para o navegador */
  w.setWindowOpenHandler(({ url }) => {
    abrirFora(url);
    return { action: "deny" };
  });
  w.on("will-navigate", (e) => {
    if (doSitio(e.url)) return;
    e.preventDefault();
    abrirFora(e.url);
  });
  w.session.setPermissionRequestHandler((_, nome, responder, d) =>
    responder(
      nome === "fullscreen" ||
        (nome === "clipboard-sanitized-write" && doSitio(d.requestingUrl)),
    ),
  );
  w.on("did-fail-load", (_, codigo, __, ___, principal) => {
    /* -3: carregamento trocado por outro, não é falha */
    if (principal && codigo !== -3)
      void janela?.loadFile(path.join(__dirname, "sem-internet.html"));
  });
  w.on("before-input-event", (e, t) => {
    if (t.type !== "keyDown") return;
    if (t.key === "F11") janela.setFullScreen(!janela.isFullScreen());
    else if (t.key === "F5") void janela.loadURL(SITIO);
    else return;
    e.preventDefault();
  });
  void janela.loadURL(SITIO).catch(() => {});
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (!janela) return;
    if (janela.isMinimized()) janela.restore();
    janela.focus();
  });
  app.on("window-all-closed", () => app.quit());
  void app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    criar();
  });
}
