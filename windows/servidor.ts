/* Faz dentro do computador o que o site publicado faria: entrega as telas, o guia de programação
   e o som das duas rádios. Só este computador alcança (127.0.0.1). */
import { readFile } from "node:fs/promises";
import { createServer, type ServerResponse } from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { carregar } from "../src/player/epg-fonte";
import { carregarGlobo } from "../src/player/epg-globo";

/* endereços fixos de propósito: não serve para outros sinais */
const RADIOS: Record<string, string> = {
  "/som/difusora": "http://midia.ac.gov.br/difusora",
  "/som/feijo": "http://midia.ac.gov.br/feijoam",
};
const TIPOS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

async function tocar(origem: string, res: ServerResponse) {
  const corte = new AbortController();
  res.on("close", () => corte.abort());
  const r = await fetch(origem, { signal: corte.signal });
  if (!r.ok || !r.body) return void res.writeHead(502).end("Sem sinal");
  res.writeHead(200, {
    "content-type": r.headers.get("content-type") ?? "audio/mpeg",
    "cache-control": "no-store",
  });
  await pipeline(Readable.fromWeb(r.body as never), res);
}

async function responder(caminho: string, canal: string | null, web: string, res: ServerResponse) {
  const radio = RADIOS[caminho];
  if (radio) return tocar(radio, res);
  if (caminho === "/epg") {
    const guia = JSON.stringify(await (canal ? carregarGlobo(canal) : carregar()));
    return void res.writeHead(200, { "content-type": "application/json" }).end(guia);
  }
  const arquivo = path.join(
    web,
    caminho === "/" || caminho === "/painel" ? "index.html" : decodeURIComponent(caminho),
  );
  const tipo = TIPOS[path.extname(arquivo)];
  /* sw.js fica de fora: as telas já estão no computador, e a cópia dele seguraria a versão velha */
  if (!arquivo.startsWith(web + path.sep) || !tipo || caminho === "/sw.js")
    return void res.writeHead(404).end();
  const corpo = await readFile(arquivo);
  res.writeHead(200, { "content-type": tipo, "cache-control": "no-cache" }).end(corpo);
}

export const ligar = (web: string, porta: number) =>
  new Promise<void>((pronto, falhou) => {
    createServer((req, res) => {
      const { pathname, searchParams } = new URL(req.url ?? "/", "http://localhost");
      responder(pathname, searchParams.get("canal"), web, res).catch((e: NodeJS.ErrnoException) => {
        if (res.headersSent) return res.destroy();
        const falta = e.code === "ENOENT" || e instanceof URIError;
        res.writeHead(falta ? 404 : pathname === "/epg" ? 503 : 502).end();
      });
    })
      .once("error", falhou)
      .listen(porta, "127.0.0.1", pronto);
  });
