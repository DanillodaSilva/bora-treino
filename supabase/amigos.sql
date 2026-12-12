create table if not exists public.cartoes (
  uid uuid primary key references auth.users (id) on delete cascade,
  apelido text not null check (apelido ~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{2,20}$'),
  codigo text not null unique check (codigo ~ '^[A-Z2-9]{8}$'),
  mostra_hoje boolean not null default true,
  capi text not null default 'Capi' check (char_length(capi) between 1 and 20),
  estagio smallint not null default 0 check (estagio between 0 and 20),
  visual jsonb not null default '{}'
    check (jsonb_typeof(visual) = 'object' and pg_column_size(visual) <= 1024),
  meta smallint not null default 3 check (meta between 1 and 7),
  semanas smallint not null default 0 check (semanas between 0 and 5000),
  semanas_ate date,
  criado_em timestamptz not null default now()
);

create table if not exists public.dias_treinados (
  uid uuid not null references public.cartoes (uid) on delete cascade,
  data date not null,
  primary key (uid, data)
);

create table if not exists public.amizades (
  a uuid not null references public.cartoes (uid) on delete cascade,
  b uuid not null references public.cartoes (uid) on delete cascade,
  pediu uuid not null,
  aceita boolean not null default false,
  criada_em timestamptz not null default now(),
  primary key (a, b),
  check (a < b),
  check (pediu in (a, b))
);
create index if not exists amizades_b on public.amizades (b);

create table if not exists public.bloqueios (
  uid uuid not null references auth.users (id) on delete cascade,
  alvo uuid not null references auth.users (id) on delete cascade,
  apelido text not null,
  primary key (uid, alvo)
);
create index if not exists bloqueios_alvo on public.bloqueios (alvo);

create table if not exists public.denuncias (
  id bigint generated always as identity primary key,
  de uuid references auth.users (id) on delete set null,
  alvo uuid references auth.users (id) on delete set null,
  apelido text not null,
  motivo text not null check (motivo in ('apelido', 'incomodo', 'finge', 'outro')),
  em timestamptz not null default now()
);

alter table public.cartoes enable row level security;
alter table public.dias_treinados enable row level security;
alter table public.amizades enable row level security;
alter table public.bloqueios enable row level security;
alter table public.denuncias enable row level security;

revoke all on public.cartoes, public.dias_treinados, public.amizades, public.bloqueios,
  public.denuncias from anon, authenticated, public;

create or replace function public.amigos_eu()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.cartoes c where c.uid = auth.uid()) then
    raise exception 'sem_cartao' using errcode = 'P0001';
  end if;
  return auth.uid();
end;
$$;

create or replace function public.amigos_novo_codigo()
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
    exit when not exists (select 1 from public.cartoes c where c.codigo = novo);
  end loop;
  return novo;
end;
$$;

create or replace function public.amigos_bloqueados(x uuid, y uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.bloqueios
    where (uid = x and alvo = y) or (uid = y and alvo = x)
  );
$$;

create or replace function public.amigos_entrar(p_apelido text, p_mostra_hoje boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  nascimento date;
begin
  if auth.uid() is null then
    raise exception 'sem_sessao' using errcode = '42501';
  end if;
  select (r.dados ->> 'nascimento')::date into nascimento
  from public.registros r
  where r.uid = auth.uid() and r.tabela = 'perfil' and r.id = 'perfil' and not r.excluido;
  if nascimento is null or nascimento > current_date - interval '18 years' then
    raise exception 'idade' using errcode = 'P0001';
  end if;
  insert into public.cartoes (uid, apelido, codigo, mostra_hoje)
  values (auth.uid(), btrim(p_apelido), public.amigos_novo_codigo(), p_mostra_hoje)
  on conflict (uid) do update
    set apelido = excluded.apelido, mostra_hoje = excluded.mostra_hoje;
end;
$$;

create or replace function public.amigos_meu_cartao()
returns table (apelido text, codigo text, mostra_hoje boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.apelido, c.codigo, c.mostra_hoje from public.cartoes c where c.uid = auth.uid();
$$;

create or replace function public.amigos_trocar_codigo()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  novo text := public.amigos_novo_codigo();
begin
  update public.cartoes set codigo = novo where uid = eu;
  return novo;
end;
$$;

create or replace function public.amigos_sair()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.cartoes where uid = auth.uid();
$$;

create or replace function public.amigos_publicar(
  p_capi text,
  p_estagio int,
  p_visual jsonb,
  p_meta int,
  p_semanas int,
  p_semanas_ate date,
  p_dias date[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
begin
  update public.cartoes
  set capi = p_capi, estagio = p_estagio, visual = p_visual, meta = p_meta,
    semanas = p_semanas, semanas_ate = p_semanas_ate
  where uid = eu;
  delete from public.dias_treinados d
  where d.uid = eu and not (d.data = any (coalesce(p_dias, '{}')));
  insert into public.dias_treinados (uid, data)
  select eu, dia from unnest(coalesce(p_dias, '{}')) as dia
  where dia between current_date - 60 and current_date + 1
  on conflict do nothing;
end;
$$;

create or replace function public.amigos_lista(p_hoje date)
returns table (
  uid uuid,
  situacao text,
  apelido text,
  capi text,
  estagio int,
  visual jsonb,
  meta int,
  dias int,
  treinou_hoje boolean,
  semanas int
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  hoje date := least(greatest(p_hoje, current_date - 1), current_date + 1);
begin
  return query
  select
    c.uid,
    case when m.aceita then 'amigo' when m.pediu = eu then 'enviado' else 'recebido' end,
    c.apelido,
    c.capi,
    c.estagio::int,
    c.visual,
    case when m.aceita then c.meta::int end,
    case when m.aceita then (
      select count(*)::int from public.dias_treinados d
      where d.uid = c.uid and d.data between date_trunc('week', hoje)::date and hoje
    ) end,
    case when m.aceita and c.mostra_hoje then exists (
      select 1 from public.dias_treinados d where d.uid = c.uid and d.data = hoje
    ) end,
    case when m.aceita then
      case when c.semanas_ate >= hoje then c.semanas::int else 0 end
    end
  from public.amizades m
  join public.cartoes c on c.uid = case when m.a = eu then m.b else m.a end
  where eu in (m.a, m.b)
  order by m.criada_em;
end;
$$;

create or replace function public.amigos_convite(p_codigo text)
returns table (situacao text, apelido text, capi text, estagio int, visual jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
begin
  return query
  select
    case
      when c.uid = eu then 'eu'
      when m.aceita then 'amigo'
      when m.pediu = eu then 'enviado'
      when m.pediu = c.uid then 'recebido'
      else 'nenhuma'
    end,
    c.apelido, c.capi, c.estagio::int, c.visual
  from public.cartoes c
  left join public.amizades m on m.a = least(eu, c.uid) and m.b = greatest(eu, c.uid)
  where c.codigo = upper(btrim(p_codigo)) and not public.amigos_bloqueados(eu, c.uid);
end;
$$;

create or replace function public.amigos_aceitar(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  pessoa uuid;
begin
  foreach pessoa in array array[least(eu, p_uid), greatest(eu, p_uid)] loop
    perform pg_advisory_xact_lock(hashtextextended(pessoa::text, 17));
    if (select count(*) from public.amizades m where pessoa in (m.a, m.b) and m.aceita) >= 100 then
      raise exception 'limite' using errcode = 'P0001';
    end if;
  end loop;
  update public.amizades m set aceita = true
  where m.a = least(eu, p_uid) and m.b = greatest(eu, p_uid) and m.pediu = p_uid;
  if not found then
    raise exception 'inexistente' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.amigos_pedir(p_codigo text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
  ela uuid;
  atual public.amizades;
begin
  select c.uid into ela from public.cartoes c
  where c.codigo = upper(btrim(p_codigo)) and c.uid <> eu
    and not public.amigos_bloqueados(eu, c.uid);
  if ela is null then
    raise exception 'inexistente' using errcode = 'P0001';
  end if;
  select * into atual from public.amizades m
  where m.a = least(eu, ela) and m.b = greatest(eu, ela);
  if found then
    if atual.aceita then
      return 'amigo';
    elsif atual.pediu = eu then
      return 'enviado';
    end if;
    perform public.amigos_aceitar(ela);
    return 'amigo';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(eu::text, 18));
  if (select count(*) from public.amizades m where m.pediu = eu and not m.aceita) >= 30
    or (select count(*) from public.amizades m where eu in (m.a, m.b) and m.aceita) >= 100
    or (select count(*) from public.amizades m
        where ela in (m.a, m.b) and m.pediu <> ela and not m.aceita) >= 100 then
    raise exception 'limite' using errcode = 'P0001';
  end if;
  insert into public.amizades (a, b, pediu) values (least(eu, ela), greatest(eu, ela), eu)
  on conflict do nothing;
  return 'enviado';
end;
$$;

create or replace function public.amigos_remover(p_uid uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.amizades
  where a = least(auth.uid(), p_uid) and b = greatest(auth.uid(), p_uid);
$$;

create or replace function public.amigos_bloquear(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
begin
  insert into public.bloqueios (uid, alvo, apelido)
  select eu, c.uid, c.apelido
  from public.cartoes c
  join public.amizades m on m.a = least(eu, c.uid) and m.b = greatest(eu, c.uid)
  where c.uid = p_uid
  on conflict do nothing;
  perform public.amigos_remover(p_uid);
end;
$$;

create or replace function public.amigos_desbloquear(p_uid uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.bloqueios where uid = auth.uid() and alvo = p_uid;
$$;

create or replace function public.amigos_lista_bloqueados()
returns table (uid uuid, apelido text)
language sql
stable
security definer
set search_path = ''
as $$
  select b.alvo, b.apelido from public.bloqueios b where b.uid = auth.uid() order by b.apelido;
$$;

create or replace function public.amigos_denunciar(p_uid uuid, p_motivo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := public.amigos_eu();
begin
  insert into public.denuncias (de, alvo, apelido, motivo)
  select eu, c.uid, c.apelido, p_motivo
  from public.cartoes c
  join public.amizades m on m.a = least(eu, c.uid) and m.b = greatest(eu, c.uid)
  where c.uid = p_uid and not exists (
    select 1 from public.denuncias d
    where d.de = eu and d.alvo = p_uid and d.em > now() - interval '1 day'
  );
end;
$$;

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'amigos\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'amigos_entrar', 'amigos_meu_cartao', 'amigos_trocar_codigo', 'amigos_sair',
      'amigos_publicar', 'amigos_lista', 'amigos_convite', 'amigos_aceitar', 'amigos_pedir',
      'amigos_remover', 'amigos_bloquear', 'amigos_desbloquear', 'amigos_lista_bloqueados',
      'amigos_denunciar'
    )
  loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
