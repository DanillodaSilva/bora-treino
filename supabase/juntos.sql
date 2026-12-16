create table if not exists public.desafios (
  id uuid primary key default gen_random_uuid(),
  a uuid not null,
  b uuid not null,
  pediu uuid not null,
  semanas smallint not null check (semanas between 1 and 4),
  inicio date not null check (extract(isodow from inicio) = 1),
  meta_a smallint check (meta_a between 2 and 7),
  meta_b smallint check (meta_b between 2 and 7),
  aceito boolean not null default false,
  criado_em timestamptz not null default now(),
  foreign key (a, b) references public.amizades (a, b) on delete cascade,
  check (a < b),
  check (pediu in (a, b)),
  check (aceito = (meta_a is not null and meta_b is not null))
);
create index if not exists desafios_dupla on public.desafios (a, b);
create index if not exists desafios_b on public.desafios (b);

create table if not exists public.combinados (
  id uuid primary key default gen_random_uuid(),
  a uuid not null,
  b uuid not null,
  pediu uuid not null,
  data date not null,
  hora time not null
    check (extract(minute from hora)::int % 15 = 0 and extract(second from hora) = 0),
  onde text check (onde ~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 .,''º-]{1,30}$' and onde = btrim(onde)),
  aceito boolean not null default false,
  criado_em timestamptz not null default now(),
  foreign key (a, b) references public.amizades (a, b) on delete cascade,
  unique (a, b, data),
  check (a < b),
  check (pediu in (a, b))
);
create index if not exists combinados_b on public.combinados (b);

alter table public.desafios enable row level security;
alter table public.combinados enable row level security;

revoke all on public.desafios, public.combinados from anon, authenticated, public;

create or replace function public.juntos_hoje(p_hoje date)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select least(greatest(coalesce(p_hoje, current_date), current_date - 1), current_date + 1);
$$;

create or replace function public.juntos_proxima_segunda(p_dia date)
returns date
language sql
immutable
security definer
set search_path = ''
as $$
  select p_dia - extract(isodow from p_dia)::int + 8;
$$;

create or replace function public.juntos_dias(p_uid uuid, p_inicio date, p_semanas int)
returns int[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_agg((
    select count(*)::int from public.dias_treinados d
    where d.uid = p_uid and d.data between p_inicio + 7 * s and p_inicio + 7 * s + 6
  ) order by s)
  from generate_series(0, p_semanas - 1) as s;
$$;

create or replace function public.juntos_travar_dupla(p_eu uuid, p_uid uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.amizades m
    where m.a = least(p_eu, p_uid) and m.b = greatest(p_eu, p_uid) and m.aceita
  ) then
    raise exception 'inexistente' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(least(p_eu, p_uid)::text, 19));
  perform pg_advisory_xact_lock(hashtextextended(greatest(p_eu, p_uid)::text, 19));
end;
$$;

create or replace function public.juntos_desafiar(p_uid uuid, p_semanas int, p_hoje date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  hoje date := public.juntos_hoje(p_hoje);
  pessoa uuid;
  novo uuid;
begin
  perform public.juntos_travar_dupla(eu, p_uid);
  if exists (
    select 1 from public.desafios d
    where d.a = least(eu, p_uid) and d.b = greatest(eu, p_uid)
      and (d.aceito or d.inicio > hoje) and d.inicio + 7 * d.semanas > hoje
  ) then
    raise exception 'repetido' using errcode = 'P0001';
  end if;
  foreach pessoa in array array[eu, p_uid] loop
    if (
      select count(*) from public.desafios d
      where pessoa in (d.a, d.b)
        and (d.aceito or d.inicio > hoje) and d.inicio + 7 * d.semanas > hoje
    ) >= 3 then
      raise exception 'limite' using errcode = 'P0001';
    end if;
  end loop;
  insert into public.desafios (a, b, pediu, semanas, inicio)
  values (
    least(eu, p_uid), greatest(eu, p_uid), eu, p_semanas, public.juntos_proxima_segunda(hoje)
  )
  returning id into novo;
  return novo;
end;
$$;

create or replace function public.juntos_responder_desafio(p_id uuid, p_aceita boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  atual public.desafios;
begin
  select * into atual from public.desafios d
  where d.id = p_id and eu in (d.a, d.b) and d.pediu <> eu and not d.aceito
  for update;
  if not found then
    raise exception 'inexistente' using errcode = 'P0001';
  end if;
  if p_aceita is not true then
    delete from public.desafios d where d.id = p_id;
    return;
  end if;
  if atual.inicio <= current_date - 1 then
    raise exception 'tarde' using errcode = 'P0001';
  end if;
  update public.desafios d
  set aceito = true,
    meta_a = (select greatest(c.meta, 2) from public.cartoes c where c.uid = d.a),
    meta_b = (select greatest(c.meta, 2) from public.cartoes c where c.uid = d.b)
  where d.id = p_id;
end;
$$;

create or replace function public.juntos_sair_do_desafio(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
begin
  delete from public.desafios d where d.id = p_id and eu in (d.a, d.b);
  if not found then
    raise exception 'inexistente' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.juntos_combinar(
  p_uid uuid,
  p_data date,
  p_hora time,
  p_onde text,
  p_hoje date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  hoje date := public.juntos_hoje(p_hoje);
  pessoa uuid;
  novo uuid;
begin
  perform public.juntos_travar_dupla(eu, p_uid);
  if p_data is null or p_data < hoje then
    raise exception 'tarde' using errcode = 'P0001';
  end if;
  if p_data > hoje + 14 then
    raise exception 'limite' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.combinados c
    where c.a = least(eu, p_uid) and c.b = greatest(eu, p_uid) and c.data = p_data
  ) then
    raise exception 'repetido' using errcode = 'P0001';
  end if;
  foreach pessoa in array array[eu, p_uid] loop
    if (
      select count(*) from public.combinados c
      where pessoa in (c.a, c.b) and c.data >= hoje
    ) >= 5 then
      raise exception 'limite' using errcode = 'P0001';
    end if;
  end loop;
  insert into public.combinados (a, b, pediu, data, hora, onde)
  values (
    least(eu, p_uid), greatest(eu, p_uid), eu, p_data, p_hora, nullif(btrim(p_onde), '')
  )
  returning id into novo;
  return novo;
end;
$$;

create or replace function public.juntos_responder_combinado(p_id uuid, p_aceita boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  atual public.combinados;
begin
  select * into atual from public.combinados c
  where c.id = p_id and eu in (c.a, c.b) and c.pediu <> eu and not c.aceito
  for update;
  if not found then
    raise exception 'inexistente' using errcode = 'P0001';
  end if;
  if p_aceita is not true then
    delete from public.combinados c where c.id = p_id;
    return;
  end if;
  if atual.data < current_date - 1 then
    raise exception 'tarde' using errcode = 'P0001';
  end if;
  update public.combinados c set aceito = true where c.id = p_id;
end;
$$;

create or replace function public.juntos_cancelar_combinado(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  atual public.combinados;
begin
  select * into atual from public.combinados c where c.id = p_id and eu in (c.a, c.b) for update;
  if not found then
    raise exception 'inexistente' using errcode = 'P0001';
  end if;
  if atual.data < current_date - 1 then
    raise exception 'tarde' using errcode = 'P0001';
  end if;
  delete from public.combinados c where c.id = p_id;
end;
$$;

create or replace function public.juntos_lista(p_hoje date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  hoje date := public.juntos_hoje(p_hoje);
begin
  delete from public.desafios d
  where eu in (d.a, d.b)
    and (d.inicio + 7 * d.semanas + 29 < hoje or (not d.aceito and d.inicio <= hoje));
  delete from public.combinados c where eu in (c.a, c.b) and c.data < hoje - 7;
  return jsonb_build_object(
    'desafios', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id,
        'uid', case when d.a = eu then d.b else d.a end,
        'pediu', d.pediu,
        'semanas', d.semanas,
        'inicio', d.inicio,
        'aceito', d.aceito,
        'minha_meta', case when d.a = eu then d.meta_a else d.meta_b end,
        'meta_amigo', case when d.a = eu then d.meta_b else d.meta_a end,
        'meus_dias', case when d.aceito then public.juntos_dias(eu, d.inicio, d.semanas) end,
        'dias_amigo', case when d.aceito then
          public.juntos_dias(case when d.a = eu then d.b else d.a end, d.inicio, d.semanas)
        end
      ) order by d.inicio, d.criado_em)
      from public.desafios d where eu in (d.a, d.b)
    ), '[]'::jsonb),
    'combinados', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'uid', case when c.a = eu then c.b else c.a end,
        'pediu', c.pediu,
        'data', c.data,
        'hora', to_char(c.hora, 'HH24:MI'),
        'onde', c.onde,
        'aceito', c.aceito,
        'os_dois_treinaram', c.aceito and (
          select count(*) from public.dias_treinados d
          where d.uid in (c.a, c.b) and d.data = c.data
        ) = 2
      ) order by c.data, c.hora)
      from public.combinados c where eu in (c.a, c.b)
    ), '[]'::jsonb)
  );
end;
$$;

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'juntos\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'juntos_desafiar', 'juntos_responder_desafio', 'juntos_sair_do_desafio', 'juntos_combinar',
      'juntos_responder_combinado', 'juntos_cancelar_combinado', 'juntos_lista'
    )
  loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
