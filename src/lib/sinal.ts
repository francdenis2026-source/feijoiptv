import catalogo from "../player/catalogo.json";

const canais = new Set(
  catalogo.db.canais
    .filter((c) => c.id.startsWith("mago-") && /^\/api\/sinal\/\d+$/.test(c.url))
    .map((c) => c.url),
);

export async function transmitirSinal(request: Request, env: unknown): Promise<Response> {
  const caminho = new URL(request.url).pathname;
  if (request.method !== "GET" || !canais.has(caminho)) return new Response(null, { status: 404 });
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return new Response(null, { status: 403 });

  const bindings = env as Record<string, unknown> | undefined;
  const modelo = bindings?.["MAGOSTREAM_URL_MODELO"] ??
    (typeof process !== "undefined" ? process.env["MAGOSTREAM_URL_MODELO"] : undefined);
  if (typeof modelo !== "string" || !modelo.includes("{id}"))
    return new Response("Fonte de transmissão não configurada.", { status: 503 });

  let origem: URL;
  try {
    origem = new URL(modelo.replace("{id}", caminho.split("/").at(-1)!));
    if (!["http:", "https:"].includes(origem.protocol) || origem.hostname !== "kraewert.top" ||
      origem.port && !["80", "443"].includes(origem.port) || origem.username || origem.password)
      throw new Error("Fonte inválida");
  } catch {
    return new Response("Configuração de transmissão inválida.", { status: 503 });
  }

  try {
    const resposta = await fetch(origem, { redirect: "manual", signal: request.signal });
    if (!resposta.ok || !resposta.body || (resposta.headers.get("content-type") ?? "").includes("text/html"))
      return new Response("A fonte não respondeu.", { status: 502 });
    return new Response(resposta.body, {
      status: 200,
      headers: {
        "Content-Type": "video/mp2t",
        "Cache-Control": "no-store, no-transform",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("A fonte não respondeu.", { status: 502 });
  }
}
