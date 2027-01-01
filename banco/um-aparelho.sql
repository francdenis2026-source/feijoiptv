-- FeijoFlix: um aparelho por código. Entrar em outro aparelho tira o anterior.
-- Cole no SQL Editor do Supabase e clique em Run. Não apaga dados e pode rodar de novo.
-- Já traz o botão Deslogar do painel.
begin;

do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'tv' and table_name = 'aparelhos' and column_name = 'trocado') then
    alter table tv.aparelhos add column trocado boolean not null default false;
    update tv.codigos set limite = 1 where limite <> 1; -- só na primeira vez; depois vale o que você escolher no painel
  end if;
end $$;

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
revoke execute on function tv.soltar(text, int, text) from public, anon, authenticated;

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

-- quem já está em mais de um aparelho fica só no que foi usado por último
select tv.soltar(codigo, limite) from tv.codigos where limite > 0;

commit;
notify pgrst, 'reload schema';
