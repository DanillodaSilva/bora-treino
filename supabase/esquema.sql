create table if not exists public.registros (
  uid uuid not null references auth.users (id) on delete cascade,
  tabela text not null check (
    tabela in ('perfil', 'fichas', 'treinos', 'exercicios', 'sessoes', 'series', 'pesagens')
  ),
  id text not null check (char_length(id) between 1 and 64),
  dados jsonb,
  atualizado_em text not null,
  excluido boolean not null default false,
  servidor_em timestamptz not null default clock_timestamp(),
  primary key (uid, tabela, id)
);

alter table public.registros drop constraint if exists registros_tamanho;
alter table public.registros add constraint registros_tamanho
  check (dados is null or pg_column_size(dados) <= 65536);

create index if not exists registros_recebimento
  on public.registros (uid, servidor_em, tabela, id);

alter table public.registros enable row level security;

revoke all on public.registros from anon, public;
grant select, insert, update on public.registros to authenticated;

drop policy if exists registros_do_dono on public.registros;
create policy registros_do_dono on public.registros
  for all to authenticated
  using ((select auth.uid()) = uid)
  with check ((select auth.uid()) = uid);

create or replace function public.registros_antes_de_gravar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.atualizado_em < old.atualizado_em then
      return null;
    end if;
    new.uid := old.uid;
  end if;
  new.servidor_em := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists registros_antes_de_gravar on public.registros;
create trigger registros_antes_de_gravar
  before insert or update on public.registros
  for each row execute function public.registros_antes_de_gravar();

create or replace function public.excluir_conta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  dono uuid := auth.uid();
begin
  if dono is null then
    raise exception 'Sem sessão.' using errcode = '42501';
  end if;
  delete from public.registros where uid = dono;
  delete from auth.users where id = dono;
end;
$$;

revoke all on function public.excluir_conta() from public, anon;
grant execute on function public.excluir_conta() to authenticated;
