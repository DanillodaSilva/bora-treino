create table if not exists public.fichas_enviadas (
  codigo text primary key check (codigo ~ '^[A-Z2-9]{8}$'),
  uid uuid not null references auth.users (id) on delete cascade,
  ficha jsonb not null
    check (jsonb_typeof(ficha) = 'object' and pg_column_size(ficha) <= 32768),
  criada_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '30 days'
);
create index if not exists fichas_enviadas_uid on public.fichas_enviadas (uid);

alter table public.fichas_enviadas enable row level security;

revoke all on public.fichas_enviadas from anon, authenticated, public;

create or replace function public.ficha_eu()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

create or replace function public.ficha_novo_codigo()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea;
  novo text;
  i int;
begin
  loop
    bytes := uuid_send(gen_random_uuid());
    novo := '';
    foreach i in array array[0, 1, 2, 3, 4, 5, 10, 11] loop
      novo := novo || substr(letras, get_byte(bytes, i) % 31 + 1, 1);
    end loop;
    exit when not exists (select 1 from public.fichas_enviadas f where f.codigo = novo);
  end loop;
  return novo;
end;
$$;

create or replace function public.ficha_enviar(p_ficha jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.ficha_eu();
  v_codigo text;
begin
  perform pg_advisory_xact_lock(hashtextextended(eu::text, 19));
  delete from public.fichas_enviadas f where f.uid = eu and f.expira_em <= now();
  delete from public.fichas_enviadas f where f.codigo in (
    select v.codigo from public.fichas_enviadas v
    where v.expira_em <= now()
    for update skip locked
  );
  update public.fichas_enviadas f
  set expira_em = now() + interval '30 days'
  where f.uid = eu and f.ficha = p_ficha
  returning f.codigo into v_codigo;
  if v_codigo is not null then
    return v_codigo;
  end if;
  if (select count(*) from public.fichas_enviadas f where f.uid = eu) >= 20 then
    raise exception 'limite' using errcode = 'P0001';
  end if;
  insert into public.fichas_enviadas (codigo, uid, ficha)
  values (public.ficha_novo_codigo(), eu, p_ficha)
  returning codigo into v_codigo;
  return v_codigo;
end;
$$;

create or replace function public.ficha_abrir(p_codigo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ficha jsonb;
begin
  perform public.ficha_eu();
  select f.ficha into v_ficha
  from public.fichas_enviadas f
  where f.codigo = p_codigo and f.expira_em > now();
  if v_ficha is null then
    raise exception 'inexistente' using errcode = 'P0001';
  end if;
  return v_ficha;
end;
$$;

create or replace function public.ficha_apagar(p_codigo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.fichas_enviadas f where f.codigo = p_codigo and f.uid = public.ficha_eu();
end;
$$;

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'ficha_eu', 'ficha_novo_codigo', 'ficha_enviar', 'ficha_abrir', 'ficha_apagar'
    )
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('ficha_enviar', 'ficha_abrir', 'ficha_apagar')
  loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
