-- FeijoFlix: botão Deslogar do painel.
-- Cole no SQL Editor do Supabase e clique em Run. Não apaga dados.
begin;

create or replace function public.tv_aparelhos_acao(p_ids text[], p_acao text, p_valor text default null) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform tv.exigir();
  if p_acao = 'sair' then -- encerra a sessão e guarda o histórico; o bloqueio, se houver, continua
    update tv.aparelhos set ficha = '', estado = 'fora', canal = null, canal_nome = null, canal_desde = null, kbps = 0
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

create or replace function public.tv_painel() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare hoje timestamptz := date_trunc('day', now() at time zone 'America/Rio_Branco') at time zone 'America/Rio_Branco';
begin
  perform tv.exigir();
  delete from tv.eventos where em < now() - interval '90 days';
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
        'aparelhos', (select count(*) from tv.aparelhos a where a.codigo = c.codigo)) order by c.dono desc, c.criado desc, c.codigo), '[]') from tv.codigos c),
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

commit;
notify pgrst, 'reload schema';
