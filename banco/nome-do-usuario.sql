-- FeijoFlix: mostra dentro da plataforma o nome de quem entrou com o PIN.
-- Cole no SQL Editor do Supabase e clique em Run. Não apaga dados e pode rodar de novo.
begin;

-- sobra da versão que pedia o nome antes do PIN, se ela chegou a ser instalada
drop function if exists public.tv_conta_achar(text);
drop function if exists tv.chave_nome(text);

-- o nome do cadastro, só para o aparelho que já entrou e prova a chave dele
create or replace function public.tv_quem(p_aparelho text, p_chave text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select c.nome from tv.aparelhos a join tv.codigos c on c.codigo = a.codigo
    where a.id = p_aparelho and a.ficha = tv.resumo(coalesce(p_chave, ''))), '')
$$;

revoke execute on function public.tv_quem(text, text) from public;
grant execute on function public.tv_quem(text, text) to anon, authenticated;

commit;
notify pgrst, 'reload schema';
