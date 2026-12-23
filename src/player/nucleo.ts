/* Guarda preferências, fala com o servidor quando existe e cuida da ativação. */
import embutido from "./catalogo.json";
import { embaralhar } from "./sha256";
import type { Catalogo, CodigoLocal } from "./tipos";

const P = "envira."; // prefixo antigo mantido: quem já ativou continua ativado
const memoria = new Map<string, unknown>();
export const ORIGINAL = embutido.db as Catalogo;
const CODIGOS = embutido.codigos as CodigoLocal[];

export function ler<T>(k: string, padrao: T): T {
  try {
    const v = localStorage.getItem(P + k);
    if (v !== null) return JSON.parse(v) as T;
  } catch {
    /* sem armazenamento: usa a memória */
  }
  return memoria.has(k) && memoria.get(k) !== null ? (memoria.get(k) as T) : padrao;
}
export function gravar(k: string, v: unknown) {
  memoria.set(k, v);
  try {
    if (v === null) localStorage.removeItem(P + k);
    else localStorage.setItem(P + k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

let aparelho = ler("aparelho", "");
if (!aparelho) {
  aparelho = "ap-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  gravar("aparelho", aparelho);
}
function nomeAparelho() {
  const u = navigator.userAgent;
  if (/Tizen/i.test(u)) return "TV Samsung";
  if (/Web0S|webOS/i.test(u)) return "TV LG";
  if (window.EnviraNativo) return "Android TV / Android";
  if (/iPhone|iPad/i.test(u)) return "iPhone ou iPad";
  return /Android/i.test(u) ? "Navegador Android" : "Navegador";
}

export class ErroServidor extends Error {
  constructor(
    m: string,
    public status = 0,
  ) {
    super(m);
  }
}
interface Pedido {
  metodo?: string;
  corpo?: unknown;
  token?: string;
  espera?: number;
}
export const Nucleo = { online: false, base: "", db: ORIGINAL };

export async function pedir<T>(caminho: string, o: Pedido = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (o.corpo !== undefined) headers["Content-Type"] = "application/json";
  if (o.token) headers["Authorization"] = "Bearer " + o.token;
  const init: RequestInit = { method: o.metodo ?? "GET", headers };
  if (o.corpo !== undefined) init.body = JSON.stringify(o.corpo);
  const r = await Promise.race([
    fetch(Nucleo.base + caminho, init),
    new Promise<never>((_, no) =>
      setTimeout(
        () => no(new ErroServidor("O servidor demorou demais para responder.")),
        o.espera ?? 10000,
      ),
    ),
  ]);
  const j = (await r.json().catch(() => null)) as (T & { erro?: string }) | null;
  if (!r.ok || !j)
    throw new ErroServidor(j?.erro || `O servidor respondeu com erro ${r.status}.`, r.status);
  return j;
}

/** Sempre termina bem: sem servidor, usa a cópia local. */
export async function iniciar() {
  Nucleo.db = ler<Catalogo | null>("db", null) ?? ler<Catalogo | null>("cache", null) ?? ORIGINAL;
  Nucleo.base = (ler("servidor", "") || (import.meta.env["VITE_SERVIDOR"] as string) || "").replace(
    /\/+$/,
    "",
  );
  if (!Nucleo.base) return;
  try {
    const r = await pedir<{ envira?: boolean }>("/api/ping", { espera: 3000 });
    if (!r.envira) return;
    Nucleo.online = true;
    Nucleo.db = await pedir<Catalogo>("/api/catalogo", { espera: 8000 });
    gravar("cache", Nucleo.db);
    if (ativado()) {
      const e = await pedir<{ bloqueado?: boolean }>(
        "/api/estado?aparelho=" + encodeURIComponent(aparelho),
      );
      if (e.bloqueado) gravar("ativacao", null);
    }
  } catch {
    /* segue com a cópia local */
  }
}
export const ativado = () => !!ler("ativacao", null);
export const codigoLocal = (codigo: string) => {
  const h = embaralhar(codigo);
  return CODIGOS.find((c) => c.h === h) ?? null;
};
export const codigosDeFabrica = CODIGOS.filter((c) => !c.dono).length;
export async function ativar(codigo: string) {
  if (Nucleo.online)
    await pedir("/api/ativar", {
      metodo: "POST",
      corpo: { codigo, aparelho, nome: nomeAparelho() },
    });
  else {
    await new Promise((ok) => setTimeout(ok, 250));
    if (!codigoLocal(codigo))
      throw new Error("Código não encontrado. Confira os números e tente de novo.");
  }
  gravar("ativacao", { em: Date.now(), modo: Nucleo.online ? "servidor" : "local" });
}
