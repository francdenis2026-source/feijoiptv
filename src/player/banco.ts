/* Conversa com o Supabase. A chave abaixo é pública por natureza: quem protege os dados são as
   funções tv_* do banco (banco/instalar.sql), que conferem a permissão de cada pedido. */
const URL_BANCO =
  (import.meta.env["VITE_BANCO_URL"] as string) || "https://borugdtkzjqhtojbauqo.supabase.co";
const CHAVE =
  (import.meta.env["VITE_BANCO_CHAVE"] as string) ||
  "sb_publishable_9auUUosxkM7qWLlRGDXMRA_uxsReo7W";

export class ErroBanco extends Error {
  constructor(
    m: string,
    public status = 0,
    public codigo = "",
  ) {
    super(m);
  }
}
interface Resposta {
  message?: string;
  msg?: string;
  code?: string;
  error_code?: string;
}
async function chamar<T>(
  caminho: string,
  corpo: unknown,
  o: { token?: string | undefined; metodo?: string; espera?: number; fica?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = { "content-type": "application/json", apikey: CHAVE };
  if (o.token) headers["authorization"] = "Bearer " + o.token;
  const corte = new AbortController();
  const relogio = setTimeout(() => corte.abort(), o.espera ?? 10000);
  let r: Response;
  try {
    r = await fetch(URL_BANCO + caminho, {
      method: o.metodo ?? "POST",
      headers,
      body: JSON.stringify(corpo ?? {}),
      signal: corte.signal,
      keepalive: !!o.fica,
    });
  } catch {
    throw new ErroBanco("O banco de dados não respondeu. Confira a internet e tente de novo.");
  } finally {
    clearTimeout(relogio);
  }
  const texto = await r.text();
  let j: unknown = null;
  try {
    j = texto ? JSON.parse(texto) : null;
  } catch {
    /* resposta sem JSON */
  }
  if (!r.ok) {
    const e = (j ?? {}) as Resposta;
    throw new ErroBanco(
      e.message || e.msg || `O banco respondeu com erro ${r.status}.`,
      r.status,
      e.code || e.error_code || "",
    );
  }
  return j as T;
}
export const rpc = <T>(
  nome: string,
  corpo: Record<string, unknown> = {},
  o: { token?: string | undefined; espera?: number; fica?: boolean } = {},
) => chamar<T>("/rest/v1/rpc/" + nome, corpo, o);

/* ---------- sessão do administrador ---------- */
interface Sessao {
  token: string;
  renova: string;
  ate: number;
  email: string;
}
const LUGAR = "envira.sessao";
export function sessao(): Sessao | null {
  try {
    return JSON.parse(sessionStorage.getItem(LUGAR) ?? "null") as Sessao | null;
  } catch {
    return null;
  }
}
interface Entrada {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}
function guardar(r: Entrada, email: string) {
  const s: Sessao = {
    token: r.access_token,
    renova: r.refresh_token,
    ate: Date.now() + r.expires_in * 1000,
    email,
  };
  sessionStorage.setItem(LUGAR, JSON.stringify(s));
  return s;
}
export async function entrar(email: string, senha: string) {
  try {
    guardar(
      await chamar<Entrada>("/auth/v1/token?grant_type=password", { email, password: senha }),
      email,
    );
  } catch (e) {
    if ((e as ErroBanco).codigo === "invalid_credentials")
      throw new ErroBanco("E-mail ou senha não conferem.", 400);
    throw e;
  }
}
export function sair() {
  const s = sessao();
  sessionStorage.removeItem(LUGAR);
  if (s) void chamar("/auth/v1/logout?scope=local", {}, { token: s.token }).catch(() => {});
}
let renovando: Promise<Sessao> | null = null;
async function valida() {
  const s = sessao();
  if (!s) throw new ErroBanco("Sua sessão terminou. Entre de novo.", 401);
  if (s.ate - Date.now() > 60000) return s;
  renovando ??= chamar<Entrada>("/auth/v1/token?grant_type=refresh_token", {
    refresh_token: s.renova,
  })
    .then((r) => guardar(r, s.email))
    .finally(() => (renovando = null));
  return renovando;
}
/** Chamada do painel, sempre com a sessão em dia. */
export async function admin<T>(nome: string, corpo: Record<string, unknown> = {}) {
  const s = await valida().catch((e: ErroBanco) => {
    if (e.status >= 400) {
      sessionStorage.removeItem(LUGAR);
      throw new ErroBanco("Sua sessão terminou. Entre de novo.", 401);
    }
    throw e;
  });
  return rpc<T>(nome, corpo, { token: s.token, espera: 20000 });
}
export async function trocarSenha(nova: string) {
  const s = await valida();
  await chamar("/auth/v1/user", { password: nova }, { token: s.token, metodo: "PUT" });
}
