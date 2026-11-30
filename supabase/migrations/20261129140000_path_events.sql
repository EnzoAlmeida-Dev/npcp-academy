-- Fase 3d: eventos de acompanhamento e prazos (D31, D49, D50, D59, D60).
-- O evento so acompanha: nao libera nem bloqueia o acesso a trilha.
-- Datas sao dias; "hoje" e calculado no horario de Brasilia.

create or replace function public.today_sao_paulo()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.path_events (
  id uuid primary key default gen_random_uuid(),
  learning_path_id uuid not null references public.learning_paths (id) on delete cascade,
  name text not null,
  starts_on date not null,
  ends_on date not null,
  -- Encerramento antecipado; nulo enquanto o evento segue o periodo normal.
  closed_on date,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint path_events_name_length check (char_length(btrim(name)) between 2 and 120),
  constraint path_events_dates check (ends_on > starts_on),
  constraint path_events_closed_after_start check (closed_on is null or closed_on >= starts_on)
);

comment on table public.path_events is
  'Eventos de acompanhamento de uma trilha (D49, D59). ends_on e o prazo da trilha para os designados (D50).';

create index path_events_path_idx on public.path_events (learning_path_id, starts_on);

create table public.path_event_members (
  event_id uuid not null references public.path_events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  added_by uuid references public.profiles (id) on delete set null,
  added_at timestamptz not null default now(),
  -- Remocao guardada (D60): a pessoa sai do evento, o registro fica.
  removed_by uuid references public.profiles (id) on delete set null,
  removed_at timestamptz,
  primary key (event_id, user_id)
);

comment on table public.path_event_members is
  'Pessoas designadas a um evento. removed_at preenchido = removida, com autor e data.';

create index path_event_members_user_idx on public.path_event_members (user_id);

create table public.path_event_blocks (
  event_id uuid not null references public.path_events (id) on delete cascade,
  block_id uuid not null references public.blocks (id) on delete cascade,
  due_on date not null,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (event_id, block_id)
);

comment on table public.path_event_blocks is
  'Prazo proprio de um bloco no evento (D50). Bloco sem linha segue ends_on.';

create index path_event_blocks_block_idx on public.path_event_blocks (block_id);

-- ---------------------------------------------------------------------------
-- Regras
-- ---------------------------------------------------------------------------

-- Ultimo dia em que o evento conta: a conclusao ou o encerramento antecipado.
create or replace function public.event_last_day(p_ends_on date, p_closed_on date)
returns date
language sql
immutable
set search_path = ''
as $$
  select least(p_ends_on, coalesce(p_closed_on, p_ends_on));
$$;

-- Serializa as escritas que afetam a sobreposicao de eventos de uma trilha.
create or replace function public.lock_path_events(p_path_id uuid)
returns void
language sql
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended('path_events:' || p_path_id::text, 0));
$$;

-- Nome de outro evento da mesma trilha, no mesmo periodo, em que a pessoa ja
-- esta designada; nulo se nao houver (D60).
create or replace function public.event_overlap_name(
  p_path_id uuid,
  p_event_id uuid,
  p_user_id uuid,
  p_starts_on date,
  p_last_day date
)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select e.name
  from public.path_events e
  join public.path_event_members m on m.event_id = e.id
  where e.learning_path_id = p_path_id
    and e.id <> p_event_id
    and m.user_id = p_user_id
    and m.removed_at is null
    and daterange(e.starts_on, public.event_last_day(e.ends_on, e.closed_on), '[]')
      && daterange(p_starts_on, p_last_day, '[]')
  order by e.starts_on
  limit 1;
$$;

-- Pode ser designada: conta ativa e vinculo aberto na trilha. Pre-requisitos
-- nao sao exigidos: o evento pode justamente inclui-los (D59, D60).
create or replace function public.can_be_designated(p_user_id uuid, p_path_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.learning_paths lp on lp.id = p_path_id
    where p.id = p_user_id
      and p.activated_at is not null
      and p.disabled_at is null
      and p.membership = any (lp.allowed_memberships)
  );
$$;

-- Evento novo so em trilha publicada; encerramento sempre com a data de hoje;
-- evento ja iniciado nao tem o inicio adiado (contornaria a regra de apagar).
create or replace function public.path_events_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := public.today_sao_paulo();
  v_conflict text;
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.learning_paths
      where id = new.learning_path_id and status = 'published'
    ) then
      raise exception 'event_path_not_published' using errcode = 'P0001';
    end if;
    new.closed_on := null;
    return new;
  end if;

  if new.learning_path_id is distinct from old.learning_path_id then
    raise exception 'event_path_immutable' using errcode = 'P0001';
  end if;
  if old.starts_on <= v_today and new.starts_on > v_today then
    raise exception 'event_start_locked' using errcode = 'P0001';
  end if;

  if old.closed_on is null and new.closed_on is not null then
    if new.starts_on > v_today then
      raise exception 'event_not_started' using errcode = 'P0001';
    end if;
    new.closed_on := v_today;
  elsif old.closed_on is not null and new.closed_on is not null then
    new.closed_on := old.closed_on;
  end if;

  if new.starts_on is distinct from old.starts_on
    or new.ends_on is distinct from old.ends_on
    or new.closed_on is distinct from old.closed_on then
    perform public.lock_path_events(new.learning_path_id);

    select public.event_overlap_name(
      new.learning_path_id, new.id, m.user_id,
      new.starts_on, public.event_last_day(new.ends_on, new.closed_on)
    )
    into v_conflict
    from public.path_event_members m
    where m.event_id = new.id
      and m.removed_at is null
      and public.event_overlap_name(
        new.learning_path_id, new.id, m.user_id,
        new.starts_on, public.event_last_day(new.ends_on, new.closed_on)
      ) is not null
    limit 1;
    if v_conflict is not null then
      raise exception 'event_member_overlap' using errcode = 'P0001',
        detail = v_conflict;
    end if;

    if exists (
      select 1 from public.path_event_blocks b
      where b.event_id = new.id
        and (b.due_on < new.starts_on or b.due_on > new.ends_on)
    ) then
      raise exception 'block_due_outside_event' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

-- Designacao: autoria pela sessao, elegibilidade e sobreposicao (D60).
create or replace function public.path_event_members_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.path_events%rowtype;
  v_conflict text;
  v_activating boolean;
begin
  if tg_op = 'UPDATE' and (
    new.event_id is distinct from old.event_id
    or new.user_id is distinct from old.user_id
  ) then
    raise exception 'event_member_immutable' using errcode = 'P0001';
  end if;

  if tg_op = 'INSERT' then
    v_activating := true;
    new.added_by := auth.uid();
    new.added_at := now();
    new.removed_by := null;
    new.removed_at := null;
  elsif old.removed_at is not null and new.removed_at is null then
    -- Volta ao evento: conta como nova designacao.
    v_activating := true;
    new.added_by := auth.uid();
    new.added_at := now();
    new.removed_by := null;
  elsif old.removed_at is null and new.removed_at is not null then
    v_activating := false;
    new.added_by := old.added_by;
    new.added_at := old.added_at;
    new.removed_by := auth.uid();
    new.removed_at := now();
  else
    -- Nada muda alem do que ja esta registrado.
    new.added_by := old.added_by;
    new.added_at := old.added_at;
    new.removed_by := old.removed_by;
    new.removed_at := old.removed_at;
    return new;
  end if;

  if not v_activating then
    return new;
  end if;

  select * into v_event from public.path_events where id = new.event_id;
  perform public.lock_path_events(v_event.learning_path_id);

  if not public.can_be_designated(new.user_id, v_event.learning_path_id) then
    raise exception 'event_member_not_eligible' using errcode = 'P0001';
  end if;

  v_conflict := public.event_overlap_name(
    v_event.learning_path_id, v_event.id, new.user_id,
    v_event.starts_on, public.event_last_day(v_event.ends_on, v_event.closed_on)
  );
  if v_conflict is not null then
    raise exception 'event_member_overlap' using errcode = 'P0001',
      detail = v_conflict;
  end if;

  return new;
end;
$$;

-- Prazo do bloco: bloco da mesma trilha, dentro do periodo do evento (D31).
create or replace function public.path_event_blocks_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.path_events%rowtype;
begin
  select * into v_event from public.path_events where id = new.event_id;

  if not exists (
    select 1 from public.blocks
    where id = new.block_id and learning_path_id = v_event.learning_path_id
  ) then
    raise exception 'block_not_in_event_path' using errcode = 'P0001';
  end if;
  if new.due_on < v_event.starts_on or new.due_on > v_event.ends_on then
    raise exception 'block_due_outside_event' using errcode = 'P0001';
  end if;

  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

create trigger path_events_audit before insert or update on public.path_events
for each row execute function public.content_audit();
create trigger path_events_rules before insert or update on public.path_events
for each row execute function public.path_events_guard();
create trigger path_event_members_rules before insert or update on public.path_event_members
for each row execute function public.path_event_members_guard();
create trigger path_event_blocks_rules before insert or update on public.path_event_blocks
for each row execute function public.path_event_blocks_guard();

-- ---------------------------------------------------------------------------
-- Pessoas do evento, para a tela de edicao
-- ---------------------------------------------------------------------------

-- Contas ativas e quem ja passou pelo evento, com e-mail (D61) e se podem ser
-- designadas. Responsaveis tecnicos nao leem profiles diretamente.
create or replace function public.list_event_people(p_event_id uuid)
returns table (
  user_id uuid,
  display_name text,
  email text,
  role public.user_role,
  membership public.membership,
  eligible boolean,
  designated boolean,
  added_at timestamptz,
  removed_at timestamptz,
  conflict_event text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_event public.path_events%rowtype;
begin
  if not public.is_content_editor() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into v_event from public.path_events where id = p_event_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  return query
  select
    p.id,
    p.display_name,
    u.email::text,
    p.role,
    p.membership,
    public.can_be_designated(p.id, v_event.learning_path_id),
    (m.user_id is not null and m.removed_at is null),
    m.added_at,
    m.removed_at,
    public.event_overlap_name(
      v_event.learning_path_id, v_event.id, p.id,
      v_event.starts_on, public.event_last_day(v_event.ends_on, v_event.closed_on)
    )
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.path_event_members m
    on m.event_id = v_event.id and m.user_id = p.id
  where m.user_id is not null
    or (p.activated_at is not null and p.disabled_at is null)
  order by coalesce(p.display_name, u.email::text);
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.path_events enable row level security;
alter table public.path_event_members enable row level security;
alter table public.path_event_blocks enable row level security;

revoke all on table public.path_events from anon, authenticated;
revoke all on table public.path_event_members from anon, authenticated;
revoke all on table public.path_event_blocks from anon, authenticated;

grant select, insert, update, delete on table public.path_events to authenticated;
grant select, insert, update on table public.path_event_members to authenticated;
grant select, insert, update, delete on table public.path_event_blocks to authenticated;

-- Responsaveis tecnicos e gerencia gerenciam eventos (D49). A leitura pelo
-- membro (prazos na tela dele) entra na etapa 3e.
create policy path_events_select on public.path_events
for select to authenticated using (public.is_content_editor());
create policy path_events_insert on public.path_events
for insert to authenticated with check (public.is_content_editor());
create policy path_events_update on public.path_events
for update to authenticated
using (public.is_content_editor()) with check (public.is_content_editor());
-- Apagar so antes do inicio; depois o evento e encerrado (D60).
create policy path_events_delete on public.path_events
for delete to authenticated
using (public.is_content_editor() and starts_on > public.today_sao_paulo());

create policy path_event_members_select on public.path_event_members
for select to authenticated using (public.is_content_editor());
create policy path_event_members_insert on public.path_event_members
for insert to authenticated with check (public.is_content_editor());
create policy path_event_members_update on public.path_event_members
for update to authenticated
using (public.is_content_editor()) with check (public.is_content_editor());

create policy path_event_blocks_select on public.path_event_blocks
for select to authenticated using (public.is_content_editor());
create policy path_event_blocks_insert on public.path_event_blocks
for insert to authenticated with check (public.is_content_editor());
create policy path_event_blocks_update on public.path_event_blocks
for update to authenticated
using (public.is_content_editor()) with check (public.is_content_editor());
create policy path_event_blocks_delete on public.path_event_blocks
for delete to authenticated using (public.is_content_editor());

revoke all on function public.today_sao_paulo() from public;
revoke all on function public.event_last_day(date, date) from public;
revoke all on function public.lock_path_events(uuid) from public;
revoke all on function public.event_overlap_name(uuid, uuid, uuid, date, date) from public;
revoke all on function public.can_be_designated(uuid, uuid) from public;
revoke all on function public.path_events_guard() from public;
revoke all on function public.path_event_members_guard() from public;
revoke all on function public.path_event_blocks_guard() from public;
revoke all on function public.list_event_people(uuid) from public;

grant execute on function public.today_sao_paulo() to authenticated;
grant execute on function public.event_last_day(date, date) to authenticated;
grant execute on function public.list_event_people(uuid) to authenticated;
-- As demais sao internas: chamadas pelos gatilhos (security definer).
