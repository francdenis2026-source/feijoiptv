-- FeijoFlix • execute depois de instalar.sql, no mesmo projeto do player.
begin;
create table if not exists tv.favoritos (
  codigo text not null references tv.codigos(codigo) on update cascade on delete cascade,
  canal text not null check (char_length(canal) between 1 and 512),
  ativo boolean not null,
  em timestamptz not null default clock_timestamp(),
  primary key (codigo, canal)
);
alter table tv.favoritos enable row level security;
revoke all on tv.favoritos from public, anon, authenticated;

create or replace function public.tv_favoritos(
  p_aparelho text, p_chave text, p_alteracoes jsonb default '{}', p_antigos text[] default '{}'
) returns text[] language plpgsql security definer set search_path = '' as $$
declare conta text;
begin
  select c.codigo into conta from tv.aparelhos a join tv.codigos c on c.codigo=a.codigo
    where a.id=p_aparelho and not a.bloqueado and coalesce(p_chave,'') <> ''
      and a.ficha=tv.resumo(p_chave) and tv.impedimento(c)=''
    for share of a;
  if not found then raise insufficient_privilege using message='Ativação inválida ou vencida'; end if;
  if jsonb_typeof(p_alteracoes) is distinct from 'object' or
     pg_column_size(p_alteracoes)>262144 or cardinality(p_antigos)>5000 then
    raise exception 'Lista inválida';
  end if;
  if p_alteracoes <> '{}' or cardinality(p_antigos)>0 then
    perform 1 from tv.codigos where codigo=conta for update;
    -- A importação de outro aparelho nunca desfaz uma remoção anterior.
    insert into tv.favoritos(codigo,canal,ativo)
      select conta,x,true from unnest(p_antigos) x where char_length(x) between 1 and 512
      on conflict do nothing;
    insert into tv.favoritos(codigo,canal,ativo)
      select conta,key,value::boolean from jsonb_each(p_alteracoes)
      where jsonb_typeof(value)='boolean'
      on conflict (codigo,canal) do update set ativo=excluded.ativo, em=clock_timestamp();
    if (select count(*) from tv.favoritos where codigo=conta)>10000 then
      raise exception 'Limite de favoritos atingido';
    end if;
  end if;
  return array(select canal from tv.favoritos where codigo=conta and ativo order by em,canal);
end $$;
revoke execute on function public.tv_favoritos(text,text,jsonb,text[]) from public;
grant execute on function public.tv_favoritos(text,text,jsonb,text[]) to anon,authenticated;
notify pgrst, 'reload schema';
commit;
