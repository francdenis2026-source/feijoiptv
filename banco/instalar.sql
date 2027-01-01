-- FeijoFlix: estrutura do banco no Supabase.
-- Cole no SQL Editor do projeto e clique em Run. Pode rodar de novo: não apaga dados.
-- As tabelas ficam no esquema "tv", que a API não expõe. O site só chama as funções tv_*.
begin;

create schema if not exists tv;
revoke all on schema tv from public, anon, authenticated;

create table if not exists tv.admins (
  usuario uuid primary key references auth.users (id) on delete cascade,
  em timestamptz not null default now()
);
create table if not exists tv.codigos (
  codigo text primary key check (codigo ~ '^\d{6}$'),
  nome text not null default '',
  nota text not null default '',
  limite int not null default 1 check (limite >= 0), -- aparelhos ao mesmo tempo; 0 = sem limite
  dias int check (dias > 0), -- validade contada a partir da primeira ativação
  vence timestamptz,
  ativo boolean not null default true,
  dono boolean not null default false,
  criado timestamptz not null default now(),
  usado timestamptz
);
create table if not exists tv.aparelhos (
  id text primary key,
  codigo text not null references tv.codigos (codigo) on delete cascade on update cascade,
  ficha text not null, -- resumo da chave que só o aparelho guarda
  nome text not null default '',
  apelido text not null default '',
  info jsonb not null default '{}',
  ip text not null default '',
  pais text not null default '',
  trocado boolean not null default false, -- saiu porque o código entrou em outro aparelho
  bloqueado boolean not null default false,
  economia boolean not null default false,
  recado text,
  estado text not null default 'parado',
  canal text,
  canal_nome text,
  canal_desde timestamptz,
  altura int not null default 0,
  kbps int not null default 0,
  bytes bigint not null default 0,
  segundos bigint not null default 0,
  travadas int not null default 0,
  criado timestamptz not null default now(),
  visto timestamptz not null default now()
);
create index if not exists aparelhos_codigo on tv.aparelhos (codigo);
create index if not exists aparelhos_visto on tv.aparelhos (visto desc);
create table if not exists tv.consumo (
  hora timestamptz not null,
  aparelho text not null,
  bytes bigint not null default 0,
  segundos int not null default 0,
  travadas int not null default 0,
  primary key (hora, aparelho)
);
create table if not exists tv.canal_dia (
  dia date not null,
  canal text not null,
  nome text not null,
  segundos bigint not null default 0,
  bytes bigint not null default 0,
  primary key (dia, canal)
);
create table if not exists tv.eventos (
  id bigint generated always as identity primary key,
  em timestamptz not null default now(),
  tipo text not null,
  texto text not null,
  aparelho text,
  codigo text,
  ip text
);
create index if not exists eventos_em on tv.eventos (em desc);
create table if not exists tv.tentativas (
  em timestamptz not null default now(),
  ip text not null
);
create index if not exists tentativas_ip on tv.tentativas (ip, em desc);
create table if not exists tv.catalogo (
  id int primary key default 1 check (id = 1),
  versao bigint not null,
  dados jsonb not null,
  em timestamptz not null default now()
);

alter table tv.admins enable row level security;
alter table tv.codigos enable row level security;
alter table tv.aparelhos enable row level security;
alter table tv.consumo enable row level security;
alter table tv.canal_dia enable row level security;
alter table tv.eventos enable row level security;
alter table tv.tentativas enable row level security;
alter table tv.catalogo enable row level security;
revoke all on all tables in schema tv from public, anon, authenticated;

-- ---------- apoio ----------
create or replace function tv.cabecalho(p text) returns text
language sql stable set search_path = '' as $$
  select coalesce(nullif(current_setting('request.headers', true), '')::json ->> p, '')
$$;
create or replace function tv.ip() returns text
language sql stable set search_path = '' as $$
  select left(coalesce(nullif(tv.cabecalho('cf-connecting-ip'), ''),
    trim(split_part(tv.cabecalho('x-forwarded-for'), ',', 1))), 64)
$$;
create or replace function tv.resumo(p text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(p, 'UTF8')), 'hex')
$$;
create or replace function tv.exigir() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from tv.admins where usuario = auth.uid()) then
    raise exception 'Esta conta não administra a plataforma.' using errcode = '42501';
  end if;
end $$;
create or replace function tv.anotar(p_tipo text, p_texto text, p_aparelho text default null, p_codigo text default null)
returns void language sql security definer set search_path = '' as $$
  delete from tv.eventos where em < now() - interval '24 hours';
  insert into tv.eventos (tipo, texto, aparelho, codigo, ip)
  values (p_tipo, left(p_texto, 300), p_aparelho, p_codigo, tv.ip())
$$;
create or replace function tv.info(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, left(p ->> k, 80)) filter (where p ->> k is not null), '{}')
  from unnest(array['tipo','sistema','navegador','tela','idioma','fuso','rede','versao']) k
$$;
-- vazio quando o código pode ser usado; senão, o motivo
create or replace function tv.impedimento(c tv.codigos) returns text
language sql stable set search_path = '' as $$
  select case when not c.ativo then 'bloqueado'
    when c.vence is not null and c.vence < now() then 'vencido' else '' end
$$;
-- o código acompanha o último aparelho: ficam as p_vagas sessões mais recentes, as outras saem
create or replace function tv.soltar(p_codigo text, p_vagas int, p_menos text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare velho text;
begin
  for velho in
    update tv.aparelhos set ficha = '', trocado = true, estado = 'fora', canal = null, canal_nome = null, canal_desde = null, kbps = 0
    where id in (select id from tv.aparelhos where codigo = p_codigo and ficha <> '' and id is distinct from p_menos
      order by visto desc, id offset greatest(p_vagas, 0))
    returning id
  loop
    perform tv.anotar('aparelho', 'Saiu: o código foi usado em outro aparelho', velho, p_codigo);
  end loop;
end $$;

-- ---------- o player ----------
create or replace function public.tv_ativar(p_codigo text, p_aparelho text, p_nome text default '', p_info jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  c tv.codigos;
  a tv.aparelhos;
  chave text;
  motivo text;
begin
  if p_aparelho is null or p_aparelho !~ '^[a-z0-9-]{8,60}$' then
    return jsonb_build_object('erro', 'Este aparelho não se identificou. Recarregue a página.');
  end if;
  if (select count(*) from tv.tentativas where ip = tv.ip() and em > now() - interval '15 minutes') >= 10 then
    return jsonb_build_object('erro', 'Muitas tentativas. Espere 15 minutos e tente de novo.');
  end if;
  select * into c from tv.codigos where codigo = p_codigo for update;
  if not found then
    insert into tv.tentativas (ip) values (tv.ip());
    delete from tv.tentativas where em < now() - interval '1 day';
    perform tv.anotar('recusa', 'Código inexistente digitado', p_aparelho);
    return jsonb_build_object('erro', 'Código não encontrado. Confira os números e tente de novo.');
  end if;
  motivo := tv.impedimento(c);
  if motivo <> '' then
    perform tv.anotar('recusa', 'Código ' || motivo || ' digitado', p_aparelho, c.codigo);
    return jsonb_build_object('erro', case motivo when 'vencido'
      then 'Este código venceu. Peça a renovação a quem passou o código.'
      else 'Este código está bloqueado. Fale com quem passou o código.' end);
  end if;
  select * into a from tv.aparelhos where id = p_aparelho;
  if found and a.bloqueado then
    return jsonb_build_object('erro', 'Este aparelho está bloqueado. Fale com quem passou o código.');
  end if;
  if c.limite > 0 then perform tv.soltar(c.codigo, c.limite - 1, p_aparelho); end if;
  chave := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into tv.aparelhos (id, codigo, ficha, nome, info, ip, pais)
  values (p_aparelho, c.codigo, tv.resumo(chave), left(coalesce(p_nome, ''), 60), tv.info(p_info), tv.ip(), left(tv.cabecalho('cf-ipcountry'), 2))
  on conflict (id) do update set codigo = excluded.codigo, ficha = excluded.ficha, nome = excluded.nome,
    info = excluded.info, ip = excluded.ip, pais = excluded.pais, trocado = false, visto = now();
  update tv.codigos set usado = now(),
    vence = case when vence is null and dias is not null then now() + make_interval(days => dias) else vence end
  where codigo = c.codigo;
  perform tv.anotar('ativacao', coalesce(nullif(left(p_nome, 60), ''), 'Aparelho') || ' ativado', p_aparelho, c.codigo);
  return jsonb_build_object('chave', chave);
end $$;

-- o nome do cadastro, só para o aparelho que já entrou e prova a chave dele
create or replace function public.tv_quem(p_aparelho text, p_chave text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select c.nome from tv.aparelhos a join tv.codigos c on c.codigo = a.codigo
    where a.id = p_aparelho and a.ficha = tv.resumo(coalesce(p_chave, ''))), '')
$$;

-- o tipo da conta e o vencimento, para a tela Sobre
create or replace function public.tv_conta(p_aparelho text, p_chave text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('dias', c.dias, 'vence', c.vence, 'dono', c.dono, 'limite', c.limite)
  from tv.aparelhos a join tv.codigos c on c.codigo = a.codigo
  where a.id = p_aparelho and a.ficha = tv.resumo(coalesce(p_chave, ''))
$$;

-- sinal de vida: o aparelho conta o que toca e recebe as ordens do painel
create or replace function public.tv_pulso(p_aparelho text, p_chave text, p_d jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a tv.aparelhos;
  c tv.codigos;
  motivo text;
  b bigint;
  s int;
  t int;
  novo text := left(nullif(p_d ->> 'canal', ''), 80);
  titulo text := left(coalesce(p_d ->> 'nome', ''), 80);
  num constant text := '^\d{1,12}$';
begin
  select * into a from tv.aparelhos where id = p_aparelho and ficha = tv.resumo(coalesce(p_chave, '')) for update;
  if not found then
    return jsonb_build_object('valido', false, 'motivo',
      case when exists (select 1 from tv.aparelhos where id = p_aparelho and trocado) then 'outro' else 'removido' end);
  end if;
  select * into c from tv.codigos where codigo = a.codigo;
  motivo := case when a.bloqueado then 'bloqueado' else tv.impedimento(c) end;
  if motivo <> '' then
    update tv.aparelhos set visto = now(), estado = 'parado', canal = null, canal_nome = null, kbps = 0, ip = tv.ip() where id = a.id;
    return jsonb_build_object('valido', false, 'motivo', motivo);
  end if;
  b := case when p_d ->> 'bytes' ~ num then least((p_d ->> 'bytes')::bigint, 2000000000) else 0 end;
  -- ninguém assiste mais tempo do que passou desde o último sinal
  s := case when p_d ->> 'segundos' ~ num
    then least((p_d ->> 'segundos')::bigint, extract(epoch from now() - a.visto)::bigint + 15, 600) else 0 end;
  t := case when p_d ->> 'travadas' ~ num then least((p_d ->> 'travadas')::bigint, 100) else 0 end;
  update tv.aparelhos set
    visto = now(), ip = tv.ip(), recado = null,
    pais = coalesce(nullif(left(tv.cabecalho('cf-ipcountry'), 2), ''), pais),
    info = case when p_d ? 'info' then tv.info(p_d -> 'info') else info end,
    estado = case when p_d ->> 'estado' in ('tocando','carregando','pausado','parado','erro','fora') then p_d ->> 'estado' else 'parado' end,
    canal_desde = case when novo is null then null when novo is distinct from canal then now() else canal_desde end,
    canal = novo, canal_nome = case when novo is null then null else titulo end,
    altura = case when p_d ->> 'altura' ~ '^\d{1,5}$' then (p_d ->> 'altura')::int else 0 end,
    kbps = case when p_d ->> 'kbps' ~ '^\d{1,7}$' then (p_d ->> 'kbps')::int else 0 end,
    bytes = bytes + b, segundos = segundos + s, travadas = travadas + t
  where id = a.id;
  if b > 0 or s > 0 or t > 0 then
    insert into tv.consumo values (date_trunc('hour', now()), a.id, b, s, t)
    on conflict (hora, aparelho) do update set bytes = tv.consumo.bytes + excluded.bytes,
      segundos = tv.consumo.segundos + excluded.segundos, travadas = tv.consumo.travadas + excluded.travadas;
  end if;
  if novo is not null and s > 0 then
    insert into tv.canal_dia values ((now() at time zone 'America/Rio_Branco')::date, novo, titulo, s, b)
    on conflict (dia, canal) do update set nome = excluded.nome,
      segundos = tv.canal_dia.segundos + excluded.segundos, bytes = tv.canal_dia.bytes + excluded.bytes;
  end if;
  return jsonb_build_object('valido', true, 'economia', a.economia, 'recado', a.recado, 'vence', c.vence,
    'catalogo', coalesce((select versao from tv.catalogo), 0));
end $$;

create or replace function public.tv_catalogo(p_versao bigint default 0) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('versao', versao, 'dados', case when versao = p_versao then null else dados end)
    from tv.catalogo), jsonb_build_object('versao', 0, 'dados', null))
$$;

-- ---------- o painel ----------
create or replace function public.tv_painel() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare hoje timestamptz := date_trunc('day', now() at time zone 'America/Rio_Branco') at time zone 'America/Rio_Branco';
begin
  perform tv.exigir();
  delete from tv.eventos where em < now() - interval '24 hours';
  delete from tv.consumo where hora < now() - interval '180 days';
  return jsonb_build_object(
    'agora', now(),
    'aparelhos', (select coalesce(jsonb_agg(to_jsonb(a) - 'ficha' || jsonb_build_object(
        'saiu', a.ficha = '',
        'online', a.visto > now() - interval '75 seconds' and a.estado <> 'fora',
        'hoje', coalesce((select sum(k.bytes) from tv.consumo k where k.aparelho = a.id and k.hora >= hoje), 0),
        'mes', coalesce((select sum(k.bytes) from tv.consumo k where k.aparelho = a.id and k.hora >= now() - interval '30 days'), 0)
      ) order by a.visto desc), '[]') from (select * from tv.aparelhos order by visto desc limit 1000) a),
    'codigos', (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('situacao', coalesce(nullif(tv.impedimento(c), ''), 'ativo'),
        'aparelhos', (select count(*) from tv.aparelhos a where a.codigo = c.codigo and a.ficha <> '')) order by c.dono desc, c.criado desc, c.codigo), '[]') from tv.codigos c),
    'horas', (select jsonb_agg(jsonb_build_object('em', h, 'bytes', coalesce(k.b, 0), 'segundos', coalesce(k.s, 0), 'aparelhos', coalesce(k.n, 0), 'travadas', coalesce(k.t, 0)) order by h)
      from generate_series(date_trunc('hour', now()) - interval '23 hours', date_trunc('hour', now()), interval '1 hour') h
      left join (select hora, sum(bytes) b, sum(segundos) s, count(*) n, sum(travadas) t from tv.consumo where hora > now() - interval '25 hours' group by hora) k on k.hora = h),
    'dias', (select jsonb_agg(jsonb_build_object('em', d::date, 'bytes', coalesce(k.b, 0), 'segundos', coalesce(k.s, 0), 'aparelhos', coalesce(k.n, 0), 'travadas', coalesce(k.t, 0)) order by d)
      from generate_series(hoje at time zone 'America/Rio_Branco' - interval '29 days', hoje at time zone 'America/Rio_Branco', interval '1 day') d
      left join (select (hora at time zone 'America/Rio_Branco')::date dia, sum(bytes) b, sum(segundos) s, count(distinct aparelho) n, sum(travadas) t
        from tv.consumo where hora > now() - interval '31 days' group by 1) k on k.dia = d::date),
    'canais', (select coalesce(jsonb_agg(x), '[]') from (select canal, max(nome) nome, sum(segundos) segundos, sum(bytes) bytes
      from tv.canal_dia where dia > (now() at time zone 'America/Rio_Branco')::date - 7 group by canal order by 3 desc limit 12) x),
    'eventos', (select coalesce(jsonb_agg(e order by e.id desc), '[]') from (select * from tv.eventos order by id desc limit 150) e),
    'recusas', (select count(*) from tv.eventos where tipo = 'recusa' and em > now() - interval '24 hours'),
    'banco', pg_database_size(current_database()),
    'catalogo', coalesce((select versao from tv.catalogo), 0)
  );
end $$;

create or replace function public.tv_codigos_criar(p_quantos int default 1, p_nome text default '', p_limite int default 1, p_dias int default null, p_nota text default '', p_codigo text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text; feitos text[] := '{}'; ok int; pedido text := nullif(trim(coalesce(p_codigo, '')), '');
begin
  perform tv.exigir();
  if p_quantos is null or p_quantos not between 1 and 200 then raise exception 'Gere de 1 a 200 códigos por vez.' using errcode = 'P0001'; end if;
  if pedido is not null and (p_quantos <> 1 or pedido !~ '^\d{6}$') then raise exception 'O código precisa ter 6 números.' using errcode = 'P0001'; end if;
  while coalesce(array_length(feitos, 1), 0) < p_quantos loop
    n := coalesce(pedido, (100000 + (('x' || substr(md5(gen_random_uuid()::text), 1, 8))::bit(32)::bigint % 900000))::text);
    if pedido is null and n ~ '^(\d)\1{5}$|^123456$|^654321$' then continue; end if;
    insert into tv.codigos (codigo, nome, limite, dias, nota)
    values (n, left(trim(coalesce(p_nome, '')), 80) || case when p_quantos > 1 then ' ' || (coalesce(array_length(feitos, 1), 0) + 1) else '' end,
      greatest(coalesce(p_limite, 1), 0), nullif(p_dias, 0), left(coalesce(p_nota, ''), 300))
    on conflict do nothing;
    get diagnostics ok = row_count;
    if ok = 1 then feitos := feitos || n;
    elsif pedido is not null then raise exception 'Este código já existe.' using errcode = 'P0001'; end if;
  end loop;
  perform tv.anotar('codigo', case when p_quantos = 1 then 'Código criado' else p_quantos || ' códigos criados' end, null, feitos[1]);
  return to_jsonb(feitos);
end $$;

create or replace function public.tv_codigo_editar(p_codigo text, p_d jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare c tv.codigos;
begin
  perform tv.exigir();
  select * into c from tv.codigos where codigo = p_codigo for update;
  if not found then raise exception 'Este código não existe mais.' using errcode = 'P0001'; end if;
  if c.dono and p_d ?| array['ativo','limite','dias'] then raise exception 'O código do dono não pode ser limitado nem bloqueado.' using errcode = 'P0001'; end if;
  update tv.codigos set
    nome = case when p_d ? 'nome' then left(trim(p_d ->> 'nome'), 80) else nome end,
    nota = case when p_d ? 'nota' then left(p_d ->> 'nota', 300) else nota end,
    limite = case when p_d ? 'limite' then greatest((p_d ->> 'limite')::int, 0) else limite end,
    ativo = case when p_d ? 'ativo' then (p_d ->> 'ativo')::boolean else ativo end,
    -- renovar conta os dias a partir de agora; vazio tira a validade
    dias = case when p_d ? 'dias' then nullif((p_d ->> 'dias')::int, 0) else dias end,
    vence = case when p_d ? 'dias' then case when usado is null then null else now() + make_interval(days => nullif((p_d ->> 'dias')::int, 0)) end else vence end
  where codigo = p_codigo returning * into c;
  if c.limite > 0 then perform tv.soltar(c.codigo, c.limite); end if;
  if p_d ? 'ativo' then perform tv.anotar('codigo', case when (p_d ->> 'ativo')::boolean then 'Conta liberada' else 'Conta bloqueada' end, null, p_codigo);
  else perform tv.anotar('codigo', 'Conta editada', null, p_codigo); end if;
end $$;

create or replace function public.tv_codigos_apagar(p_codigos text[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform tv.exigir();
  delete from tv.codigos where codigo = any (p_codigos) and not dono;
  get diagnostics n = row_count;
  if n > 0 then perform tv.anotar('exclusao', case when n = 1 then 'Conta excluída' else n || ' contas excluídas' end, null, p_codigos[1]); end if;
  return n;
end $$;

create or replace function public.tv_aparelhos_acao(p_ids text[], p_acao text, p_valor text default null) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform tv.exigir();
  if p_acao = 'sair' then -- encerra a sessão e guarda o histórico; o bloqueio, se houver, continua
    update tv.aparelhos set ficha = '', trocado = false, estado = 'fora', canal = null, canal_nome = null, canal_desde = null, kbps = 0
    where id = any (p_ids) and ficha <> '';
  elsif p_acao = 'remover' then delete from tv.aparelhos where id = any (p_ids);
  elsif p_acao in ('bloquear', 'liberar') then update tv.aparelhos set bloqueado = (p_acao = 'bloquear') where id = any (p_ids);
  elsif p_acao in ('economia', 'normal') then update tv.aparelhos set economia = (p_acao = 'economia') where id = any (p_ids);
  elsif p_acao = 'recado' then update tv.aparelhos set recado = nullif(left(trim(p_valor), 200), '') where id = any (p_ids);
  elsif p_acao = 'renomear' then update tv.aparelhos set apelido = left(trim(coalesce(p_valor, '')), 60) where id = any (p_ids);
  else raise exception 'Ação desconhecida.' using errcode = 'P0001'; end if;
  get diagnostics n = row_count;
  if n > 0 then
    perform tv.anotar(case when p_acao = 'remover' then 'exclusao' when p_acao in ('bloquear','liberar') then 'bloqueio' else 'aparelho' end,
      case p_acao when 'sair' then 'Aparelho deslogado' when 'remover' then 'Aparelho excluído' when 'bloquear' then 'Aparelho bloqueado' when 'liberar' then 'Aparelho liberado'
        when 'economia' then 'Banda limitada' when 'normal' then 'Banda liberada' when 'recado' then 'Mensagem enviada' else 'Aparelho renomeado' end
      || case when n > 1 then ' (' || n || ' aparelhos)' else '' end, p_ids[1]);
  end if;
  return n;
end $$;

create or replace function public.tv_catalogo_salvar(p_dados jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  perform tv.exigir();
  if p_dados is null or p_dados = 'null'::jsonb then
    delete from tv.catalogo;
    perform tv.anotar('catalogo', 'Catálogo original de volta');
    return 0;
  end if;
  if jsonb_typeof(p_dados -> 'canais') is distinct from 'array' or jsonb_typeof(p_dados -> 'categorias') is distinct from 'array' then
    raise exception 'Este catálogo está incompleto.' using errcode = 'P0001';
  end if;
  insert into tv.catalogo (id, versao, dados) values (1, v, p_dados)
  on conflict (id) do update set versao = excluded.versao, dados = excluded.dados, em = now();
  perform tv.anotar('catalogo', 'Catálogo salvo');
  return v;
end $$;

create or replace function public.tv_dono_trocar(p_novo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform tv.exigir();
  if p_novo !~ '^\d{6}$' then raise exception 'O código precisa ter 6 números.' using errcode = 'P0001'; end if;
  if exists (select 1 from tv.codigos where codigo = p_novo and not dono) then raise exception 'Este código já existe.' using errcode = 'P0001'; end if;
  update tv.codigos set codigo = p_novo where dono;
  perform tv.anotar('codigo', 'Código do dono trocado');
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

-- ---------- histórico de acessos (igual ao banco/acessos.sql) ----------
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

-- ---------- quem pode chamar o quê ----------
revoke execute on all functions in schema tv from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'tv\_%' loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated', f);
    if f::text ~ '^(public\.)?tv_(ativar|pulso|catalogo|quem|conta)\(' then
      execute format('grant execute on function %s to anon', f);
    end if;
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
