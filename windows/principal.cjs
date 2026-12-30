/* FeijoFlix para Windows: as telas ficam no próprio programa e não dependem do site. */
const { app, BrowserWindow, dialog, Menu, shell } = require("electron");
const path = require("node:path");

const { ligar } = require("./app/servidor.cjs");

/* não mude a porta: a ativação de cada pessoa fica guardada neste endereço */
const PORTA = 47831;
const SITIO = `http://localhost:${PORTA}`;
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
      nome === "fullscreen" || (nome === "clipboard-sanitized-write" && doSitio(d.requestingUrl)),
    ),
  );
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
  void app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    try {
      await ligar(path.join(__dirname, "app", "web"), PORTA);
    } catch {
      dialog.showErrorBox(
        "FeijoFlix",
        "Outro programa está usando o endereço de que o FeijoFlix precisa. Reinicie o computador e tente de novo.",
      );
      return app.quit();
    }
    criar();
  });
}
