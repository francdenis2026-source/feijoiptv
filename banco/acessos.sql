-- FeijoFlix: histórico de quem entrou, quando e por quanto tempo.
-- Cole no SQL Editor do Supabase e clique em Run. Não apaga dados e pode rodar de novo.
-- O histórico começa a contar a partir de agora e não é apagado com o tempo.
begin;

alter table tv.aparelhos add column if not exists desde timestamptz; -- início do acesso atual
create table if not exists tv.acessos (
  id bigint generated always as identity primary key,
  aparelho text not null, -- sem referência: o registro fica mesmo se o aparelho ou a conta for excluída
  codigo text not null,
  nome text not null default '',
  modelo text not null default '',
  entrou timestamptz not null default now(),
  visto timestamptz not null default now(),
  fim boolean not null default false
);
create index if not exists acessos_aberto on tv.acessos (aparelho) where not fim;
alter table tv.acessos enable row level security;

-- cada sinal de vida estica o acesso aberto; 5 minutos sem sinal, e o próximo sinal abre outro
create or replace function tv.acesso() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c tv.codigos;
begin
  if tg_op = 'DELETE' then
    update tv.acessos set fim = true where aparelho = old.id and not fim;
    return old;
  end if;
  select * into c from tv.codigos where codigo = new.codigo;
  if new.ficha = '' or new.bloqueado or tv.impedimento(c) <> '' then
    update tv.acessos set fim = true where aparelho = new.id and not fim;
    new.desde := null;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.visto = old.visto then return new; end if; -- ordem do painel, não sinal do aparelho
  update tv.acessos set visto = new.visto
    where aparelho = new.id and codigo = new.codigo and not fim and visto > now() - interval '5 minutes'
    returning entrou into new.desde;
  if not found then
    update tv.acessos set fim = true where aparelho = new.id and not fim;
    insert into tv.acessos (aparelho, codigo, nome, modelo)
      values (new.id, new.codigo, coalesce(nullif(new.apelido, ''), c.nome, ''), new.nome)
      returning entrou into new.desde;
  end if;
  return new;
end $$;
create or replace trigger acesso before insert or delete or update of visto, ficha, bloqueado on tv.aparelhos
  for each row execute function tv.acesso();

-- 100 acessos por vez, do mais novo para o mais antigo
create or replace function public.tv_acessos(p_antes bigint default null, p_busca text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform tv.exigir();
  return (select coalesce(jsonb_agg(x order by x.id desc), '[]') from (
    select s.id, s.codigo, s.nome, s.modelo, s.entrou, s.visto,
      not s.fim and s.visto > now() - interval '75 seconds' and coalesce(a.estado, 'fora') <> 'fora' as logado
    from tv.acessos s left join tv.aparelhos a on a.id = s.aparelho
    where (p_antes is null or s.id < p_antes)
      and strpos(upper(s.nome || ' ' || s.modelo || ' ' || s.codigo), upper(trim(coalesce(p_busca, '')))) > 0
    order by s.id desc limit 100) x);
end $$;

revoke execute on function tv.acesso() from public, anon, authenticated;
revoke execute on function public.tv_acessos(bigint, text) from public, anon;
grant execute on function public.tv_acessos(bigint, text) to authenticated;

commit;
notify pgrst, 'reload schema';
