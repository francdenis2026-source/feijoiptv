// Executar: node scripts/auditar-canais.mjs
// Auditoria conservadora: nunca altera o catálogo. HTTP 200 não garante reprodução.
import { readFile } from "node:fs/promises";
const { db } = JSON.parse(
  await readFile(new URL("../src/player/catalogo.json", import.meta.url), "utf8"),
);
const CONCORRENCIA = 12;
const TIMEOUT = 12000;
async function testar(c) {
  if (!/^https?:\/\//.test(c.url)) return { estado: "local", nota: "Testar na plataforma" };
  if (c.tipo === "youtube") return { estado: "externo", nota: "Testar reprodução no YouTube" };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  let reader;
  try {
    const r = await fetch(c.url, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: { "user-agent": "Mozilla/5.0", origin: "https://feijoflix.lovable.app" },
    });
    if (!r.ok) {
      await r.body?.cancel();
      return { estado: "inconclusivo", http: r.status };
    }
    if (c.tipo === "site") {
      await r.body?.cancel();
      return { estado: "pagina", http: r.status };
    }
    reader = r.body?.getReader();
    const chunk = await reader?.read();
    const inicio = new TextDecoder().decode(chunk?.value?.slice(0, 1024));
    const mime = r.headers.get("content-type") ?? "";
    if (inicio.trimStart().startsWith("#EXTM3U"))
      return {
        estado: "manifesto",
        http: r.status,
        cors: r.headers.get("access-control-allow-origin"),
      };
    if (/^(audio|video)\//i.test(mime)) return { estado: "midia", http: r.status, mime };
    return { estado: "inconclusivo", http: r.status, mime };
  } catch (e) {
    return { estado: "inconclusivo", nota: String(e).slice(0, 120) };
  } finally {
    clearTimeout(timer);
    try {
      await reader?.cancel();
    } catch {}
  }
}
const resultados = [];
let cursor = 0;
await Promise.all(
  Array.from({ length: CONCORRENCIA }, async () => {
    for (;;) {
      const i = cursor++;
      const c = db.canais[i];
      if (!c) return;
      let r = await testar(c);
      if (r.http === 404 || r.http === 410) {
        const segundo = await testar(c);
        if (segundo.http === 404 || segundo.http === 410)
          r = { ...segundo, estado: "nao_encontrado_repetido" };
        else r = segundo;
      }
      resultados[i] = { id: c.id, nome: c.nome, tipo: c.tipo, oculto: !!c.oculto, ...r };
    }
  }),
);
const resumo = {};
for (const r of resultados) resumo[r.estado] = (resumo[r.estado] ?? 0) + 1;
console.log(JSON.stringify({ atualizado: new Date().toISOString(), resumo, resultados }, null, 2));
