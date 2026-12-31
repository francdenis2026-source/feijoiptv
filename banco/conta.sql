-- FeijoFlix: mostra na tela Sobre o tipo da conta e quando ela vence.
-- Cole no SQL Editor do Supabase e clique em Run. Não apaga dados e pode rodar de novo.
begin;

-- só responde ao aparelho que já entrou e prova a chave dele
create or replace function public.tv_conta(p_aparelho text, p_chave text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('dias', c.dias, 'vence', c.vence, 'dono', c.dono, 'limite', c.limite)
  from tv.aparelhos a join tv.codigos c on c.codigo = a.codigo
  where a.id = p_aparelho and a.ficha = tv.resumo(coalesce(p_chave, ''))
$$;

revoke execute on function public.tv_conta(text, text) from public;
grant execute on function public.tv_conta(text, text) to anon, authenticated;

commit;
notify pgrst, 'reload schema';
