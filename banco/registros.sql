-- FeijoFlix: apaga os registros da página Segurança depois de 24 horas e liga o botão Apagar registros.
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar de novo.
-- Não mexe em contas, aparelhos, canais nem no Histórico de acessos.
begin;

-- cada registro novo leva embora os que passaram de 24 horas
create or replace function tv.anotar(p_tipo text, p_texto text, p_aparelho text default null, p_codigo text default null)
returns void language sql security definer set search_path = '' as $$
  delete from tv.eventos where em < now() - interval '24 hours';
  insert into tv.eventos (tipo, texto, aparelho, codigo, ip)
  values (p_tipo, left(p_texto, 300), p_aparelho, p_codigo, tv.ip())
$$;
-- abrir o painel também limpa: o prazo dele era de 90 dias
do $$
begin
  execute replace(pg_get_functiondef('public.tv_painel()'::regprocedure), 'interval ''90 days''', 'interval ''24 hours''');
end $$;

-- botão Apagar registros: tudo, ou só um tipo
create or replace function public.tv_registros_apagar(p_tipo text default '') returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform tv.exigir();
  delete from tv.eventos where coalesce(p_tipo, '') = '' or tipo = p_tipo;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function tv.anotar(text, text, text, text) from public, anon, authenticated;
revoke execute on function public.tv_registros_apagar(text) from public, anon;
grant execute on function public.tv_registros_apagar(text) to authenticated;

commit;
notify pgrst, 'reload schema';
