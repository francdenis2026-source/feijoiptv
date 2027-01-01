import { useCallback, useEffect, useRef, useState } from "react";
import { gravar, ler, sessaoFavoritos } from "./nucleo";
import { rpc } from "./banco";

type Alteracoes = Record<string, boolean>;
type Cache = { ids: string[]; antigos: string[]; alteracoes: Alteracoes };

export function juntarFavoritos(ids: string[], alteracoes: Alteracoes) {
  const atual = new Set(ids);
  for (const [id, ativo] of Object.entries(alteracoes)) {
    if (ativo) atual.add(id);
    else atual.delete(id);
  }
  return [...atual];
}

export function useFavoritos(ativo: boolean, aberto: boolean) {
  const [favoritos, mostrar] = useState<string[]>([]);
  const [estado, status] = useState("Neste aparelho");
  const alternar = useRef<(id: string) => boolean>(() => false);
  const atualizar = useRef<() => void>(() => {});
  useEffect(() => {
    if (!ativo) return;
    const { chave, aparelho, pasta } = sessaoFavoritos();
    const local = "favoritos." + pasta;
    const antigos = ler<string[]>("favoritos", []);
    const inicial: Cache = { ids: antigos, antigos, alteracoes: {} };
    const recuperar = () => ler<Cache>(local, inicial);
    if (antigos.length && gravar(local, recuperar())) gravar("favoritos", null);
    mostrar(recuperar().ids);
    let saiu = false;
    let ocupado = false;
    let repetir = false;
    const vigente = () =>
      !saiu && sessaoFavoritos().pasta === pasta && sessaoFavoritos().chave === chave;
    const sincronizar = async () => {
      if (!chave || !vigente()) return;
      if (ocupado) {
        repetir = true;
        return;
      }
      ocupado = true;
      const envio = recuperar();
      try {
        const ids = await rpc<string[]>(
          "tv_favoritos",
          {
            p_aparelho: aparelho,
            p_chave: chave,
            p_alteracoes: envio.alteracoes,
            p_antigos: envio.antigos,
          },
          { fica: Object.keys(envio.alteracoes).length > 0 },
        );
        if (!vigente() || !Array.isArray(ids)) return;
        const pendentes = { ...recuperar().alteracoes };
        for (const [id, valor] of Object.entries(envio.alteracoes))
          if (pendentes[id] === valor) delete pendentes[id];
        const lista = juntarFavoritos(ids, pendentes);
        gravar(local, { ids: lista, antigos: [], alteracoes: pendentes });
        mostrar(lista);
        status(Object.keys(pendentes).length ? "Salvando…" : "Sincronizados");
      } catch {
        if (vigente()) status("Neste aparelho • sincronização pendente");
      } finally {
        ocupado = false;
        if (repetir && vigente()) {
          repetir = false;
          void sincronizar();
        }
      }
    };
    alternar.current = (id) => {
      if (!vigente()) return false;
      const cache = recuperar();
      const adicionar = !cache.ids.includes(id);
      cache.alteracoes = { ...cache.alteracoes, [id]: adicionar };
      cache.ids = juntarFavoritos(cache.ids, cache.alteracoes);
      gravar(local, cache);
      mostrar(cache.ids);
      status(chave ? "Salvando…" : "Neste aparelho");
      void sincronizar();
      return adicionar;
    };
    const retomar = () => {
      if (!document.hidden) void sincronizar();
    };
    const outraAba = (e: StorageEvent) => {
      if (e.key === "envira." + local && vigente()) mostrar(recuperar().ids);
      if (e.key === "envira.ativacao" && !vigente()) mostrar([]);
    };
    atualizar.current = retomar;
    status(chave ? "Sincronizando…" : "Neste aparelho");
    void sincronizar();
    const timer = setInterval(retomar, 30000);
    window.addEventListener("online", retomar);
    window.addEventListener("storage", outraAba);
    document.addEventListener("visibilitychange", retomar);
    return () => {
      saiu = true;
      clearInterval(timer);
      window.removeEventListener("online", retomar);
      window.removeEventListener("storage", outraAba);
      document.removeEventListener("visibilitychange", retomar);
    };
  }, [ativo]);
  useEffect(() => {
    if (aberto && ativo) atualizar.current();
  }, [aberto, ativo]);
  return {
    favoritos: ativo ? favoritos : [],
    estado,
    alternar: useCallback((id: string) => alternar.current(id), []),
  };
}
