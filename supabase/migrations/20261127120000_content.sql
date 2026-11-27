-- Fase 3b: esquema de conteudo (D38-D45, D23, D26, D27, D33, D53-D55).
-- Trilha -> blocos -> (modulos de videos e entregas, em uma sequencia unica).
-- Cada bloco tem a sua competencia (que e o titulo de perfil), criada com ele
-- e concedida ao concluir o bloco (D53).
-- Escrita direta sob RLS para responsaveis tecnicos e gerencia; invariantes em
-- CHECKs e gatilhos. Autoria e datas vem da sessao, nunca do cliente.

create type public.content_status as enum ('draft', 'published', 'archived');

create type public.item_type as enum (
  'video',
  'open_question',
  'link_submission',
  'block_final',
  'path_final'
);

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  allowed_memberships public.membership[] not null default '{trainee,efetivado}',
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint learning_paths_title_length check (char_length(btrim(title)) between 2 and 120),
  constraint learning_paths_slug_format check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80
  ),
  constraint learning_paths_description_length check (char_length(description) <= 4000),
  constraint learning_paths_memberships_not_empty check (cardinality(allowed_memberships) >= 1)
);

comment on table public.learning_paths is
  'Trilhas de aprendizagem (D38, D39). Acesso por vinculo (D44) e pre-requisitos (D27).';

create table public.learning_path_prerequisites (
  learning_path_id uuid not null references public.learning_paths (id) on delete cascade,
  required_path_id uuid not null references public.learning_paths (id) on delete cascade,
  applies_to public.membership not null default 'trainee',
  created_at timestamptz not null default now(),
  primary key (learning_path_id, required_path_id, applies_to),
  constraint learning_path_prerequisites_not_self check (learning_path_id <> required_path_id)
);

comment on table public.learning_path_prerequisites is
  'Trilha exige a conclusao de outra, para o vinculo indicado (D27, D44).';

create index learning_path_prerequisites_required_idx
  on public.learning_path_prerequisites (required_path_id);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  learning_path_id uuid not null references public.learning_paths (id) on delete cascade,
  title text not null,
  description text not null default '',
  competency_title text not null,
  competency_description text not null default '',
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blocks_title_length check (char_length(btrim(title)) between 2 and 120),
  constraint blocks_competency_title_length check (
    char_length(btrim(competency_title)) between 2 and 60
  ),
  constraint blocks_competency_description_length check (
    char_length(competency_description) <= 2000
  ),
  constraint blocks_description_length check (char_length(description) <= 4000)
);

comment on table public.blocks is
  'Blocos de uma trilha (D38). competency_title e a competencia do bloco, exibida como titulo de perfil, concedida ao concluir (D42, D53).';

create index blocks_path_order_idx on public.blocks (learning_path_id, sort_order);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  block_id uuid not null references public.blocks (id) on delete cascade,
  title text not null,
  description text not null default '',
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint modules_title_length check (char_length(btrim(title)) between 2 and 120),
  constraint modules_description_length check (char_length(description) <= 4000)
);

comment on table public.modules is
  'Modulos de videos de um bloco (D55). Compartilham a sequencia do bloco com as entregas.';

create index modules_block_order_idx on public.modules (block_id, sort_order);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  block_id uuid references public.blocks (id) on delete cascade,
  module_id uuid references public.modules (id) on delete cascade,
  learning_path_id uuid references public.learning_paths (id) on delete cascade,
  item_type public.item_type not null,
  title text not null,
  instructions text not null default '',
  url text,
  approval_criteria text,
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint items_title_length check (char_length(btrim(title)) between 2 and 120),
  constraint items_instructions_length check (char_length(instructions) <= 10000),
  -- Video fica em um modulo do bloco; entregas ficam direto no bloco; a entrega
  -- geral pertence a trilha (D38, D55).
  constraint items_parent check (
    (item_type = 'path_final'
      and learning_path_id is not null and block_id is null and module_id is null)
    or (item_type = 'video'
      and block_id is not null and module_id is not null and learning_path_id is null)
    or (item_type not in ('path_final', 'video')
      and block_id is not null and module_id is null and learning_path_id is null)
  ),
  constraint items_url_format check (
    url is null or (url ~ '^https?://[^[:space:]]+$' and char_length(url) <= 2048)
  ),
  constraint items_video_url check (item_type <> 'video' or url is not null),
  -- Entregas sao revisadas: precisam de criterio de aprovacao (D40).
  constraint items_approval_criteria check (
    item_type = 'video'
    or (
      approval_criteria is not null
      and char_length(btrim(approval_criteria)) between 2 and 4000
    )
  )
);

comment on table public.items is
  'Videos (em modulos), entregas do bloco e entrega geral da trilha (D38, D40, D55). sort_order: videos dentro do modulo; entregas na sequencia do bloco, junto com os modulos.';

create index items_block_order_idx on public.items (block_id, sort_order) where block_id is not null;
create index items_path_idx on public.items (learning_path_id) where learning_path_id is not null;
create index items_module_order_idx on public.items (module_id, sort_order) where module_id is not null;

-- Uma entrega final ativa por bloco e uma entrega geral ativa por trilha (D45).
create unique index items_one_block_final
  on public.items (block_id)
  where item_type = 'block_final' and status <> 'archived';

create unique index items_one_path_final
  on public.items (learning_path_id)
  where item_type = 'path_final' and status <> 'archived';

-- ---------------------------------------------------------------------------
-- Gatilhos de integridade
-- ---------------------------------------------------------------------------

-- Autoria e datas vem da sessao; o cliente nao escolhe quem criou ou alterou.
create or replace function public.content_audit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

-- Status: publicado nao volta para rascunho; arquivado pode ser republicado.
-- Apagar so rascunho (politicas de RLS, D54). published_at marca a primeira
-- publicacao.
create or replace function public.content_status_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.published_at := old.published_at;
    if new.status is distinct from old.status
      and (old.status::text, new.status::text) not in (
        ('draft', 'published'),
        ('draft', 'archived'),
        ('published', 'archived'),
        ('archived', 'published')
      ) then
      raise exception 'invalid_status_transition' using errcode = 'P0001';
    end if;
  else
    new.published_at := null;
  end if;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

-- Bloco nao muda de trilha.
create or replace function public.blocks_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.learning_path_id is distinct from old.learning_path_id then
    raise exception 'block_parent_immutable' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Modulo nao muda de bloco.
create or replace function public.modules_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.block_id is distinct from old.block_id then
    raise exception 'module_parent_immutable' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Video so entra em modulo do mesmo bloco.
create or replace function public.items_module_same_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.module_id is not null and not exists (
    select 1 from public.modules m
    where m.id = new.module_id and m.block_id = new.block_id
  ) then
    raise exception 'module_not_in_block' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Item nao muda de bloco/modulo/trilha, e o tipo fica fixo depois da primeira publicacao.
create or replace function public.items_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.block_id is distinct from old.block_id
    or new.module_id is distinct from old.module_id
    or new.learning_path_id is distinct from old.learning_path_id then
    raise exception 'item_parent_immutable' using errcode = 'P0001';
  end if;
  if new.item_type is distinct from old.item_type and old.published_at is not null then
    raise exception 'item_type_locked' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Pre-requisitos nao podem formar ciclo. O bloqueio da tabela evita que duas
-- insercoes concorrentes fechem um ciclo juntas.
create or replace function public.prerequisites_no_cycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  lock table public.learning_path_prerequisites in share row exclusive mode;

  if exists (
    with recursive chain (path_id) as (
      select pr.required_path_id
      from public.learning_path_prerequisites pr
      where pr.learning_path_id = new.required_path_id
      union
      select pr.required_path_id
      from public.learning_path_prerequisites pr
      join chain c on pr.learning_path_id = c.path_id
    )
    select 1 from chain where path_id = new.learning_path_id
  ) then
    raise exception 'prerequisite_cycle' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger learning_paths_audit before insert or update on public.learning_paths
for each row execute function public.content_audit();
create trigger learning_paths_status before insert or update on public.learning_paths
for each row execute function public.content_status_guard();

create trigger blocks_audit before insert or update on public.blocks
for each row execute function public.content_audit();
create trigger blocks_status before insert or update on public.blocks
for each row execute function public.content_status_guard();
create trigger blocks_parent before update on public.blocks
for each row execute function public.blocks_guard();

create trigger modules_audit before insert or update on public.modules
for each row execute function public.content_audit();
create trigger modules_status before insert or update on public.modules
for each row execute function public.content_status_guard();
create trigger modules_parent before update on public.modules
for each row execute function public.modules_guard();

create trigger items_audit before insert or update on public.items
for each row execute function public.content_audit();
create trigger items_status before insert or update on public.items
for each row execute function public.content_status_guard();
create trigger items_parent before update on public.items
for each row execute function public.items_guard();
create trigger items_module_block before insert on public.items
for each row execute function public.items_module_same_block();

create trigger learning_path_prerequisites_cycle
before insert or update on public.learning_path_prerequisites
for each row execute function public.prerequisites_no_cycle();

-- ---------------------------------------------------------------------------
-- Regra de acesso (D27, D33, D44)
-- ---------------------------------------------------------------------------

-- Vinculo do usuario ativo da sessao (nulo se inativo ou desativado).
create or replace function public.current_membership()
returns public.membership
language sql
stable
security definer
set search_path = ''
as $$
  select p.membership
  from public.profiles p
  where p.id = auth.uid()
    and p.activated_at is not null
    and p.disabled_at is null;
$$;

create or replace function public.is_content_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role_at_least('reviewer');
$$;

-- Conclusao de trilha (D32). Ainda nao existe progresso: ate a Fase 4, nenhuma
-- trilha conta como concluida, entao pre-requisitos aplicaveis bloqueiam.
create or replace function public.is_path_completed(p_user_id uuid, p_path_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select false;
$$;

-- Acesso de uma pessoa a uma trilha: publicada, vinculo permitido e
-- pre-requisitos aplicaveis ao vinculo concluidos. Interna.
create or replace function public.user_can_access_path(p_user_id uuid, p_path_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.learning_paths lp
    join public.profiles p on p.id = p_user_id
    where lp.id = p_path_id
      and lp.status = 'published'
      and p.activated_at is not null
      and p.disabled_at is null
      and p.membership = any (lp.allowed_memberships)
      and not exists (
        select 1
        from public.learning_path_prerequisites pr
        where pr.learning_path_id = lp.id
          and pr.applies_to = p.membership
          and not public.is_path_completed(p_user_id, pr.required_path_id)
      )
  );
$$;

-- Versao para a sessao, usada pelas politicas de RLS.
create or replace function public.can_access_path(p_path_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.user_can_access_path(auth.uid(), p_path_id);
$$;

-- Item visivel ao membro: publicado (verificado na politica), bloco publicado,
-- modulo publicado (videos) e trilha acessivel; a entrega geral depende so da
-- trilha.
create or replace function public.item_parent_visible(
  p_block_id uuid,
  p_module_id uuid,
  p_path_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_block_id is not null then exists (
      select 1
      from public.blocks b
      where b.id = p_block_id
        and b.status = 'published'
        and public.can_access_path(b.learning_path_id)
        and (
          p_module_id is null
          or exists (
            select 1 from public.modules m
            where m.id = p_module_id and m.status = 'published'
          )
        )
    )
    else public.can_access_path(p_path_id)
  end;
$$;

-- Catalogo do membro (RF-04): trilhas publicadas abertas ao seu vinculo, com
-- indicacao de bloqueio e os pre-requisitos que faltam.
create or replace function public.list_catalog()
returns table (
  id uuid,
  slug text,
  title text,
  description text,
  accessible boolean,
  missing_prerequisites text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    lp.id,
    lp.slug,
    lp.title,
    lp.description,
    public.can_access_path(lp.id),
    coalesce(
      (
        select array_agg(r.title order by r.title)
        from public.learning_path_prerequisites pr
        join public.learning_paths r on r.id = pr.required_path_id
        where pr.learning_path_id = lp.id
          and pr.applies_to = m.membership
          and not public.is_path_completed(auth.uid(), pr.required_path_id)
      ),
      '{}'
    )
  from public.learning_paths lp
  cross join (select public.current_membership() as membership) m
  where lp.status = 'published'
    and m.membership is not null
    and m.membership = any (lp.allowed_memberships)
  order by lp.sort_order, lp.title;
$$;

-- ---------------------------------------------------------------------------
-- RLS e grants
-- ---------------------------------------------------------------------------

alter table public.learning_paths enable row level security;
alter table public.learning_path_prerequisites enable row level security;
alter table public.blocks enable row level security;
alter table public.items enable row level security;
alter table public.modules enable row level security;

revoke all on table public.learning_paths from anon, authenticated;
revoke all on table public.learning_path_prerequisites from anon, authenticated;
revoke all on table public.blocks from anon, authenticated;
revoke all on table public.items from anon, authenticated;
revoke all on table public.modules from anon, authenticated;

grant select, insert, update, delete on table public.learning_paths to authenticated;
grant select, insert, delete on table public.learning_path_prerequisites to authenticated;
grant select, insert, update, delete on table public.blocks to authenticated;
grant select, insert, update, delete on table public.items to authenticated;
grant select, insert, update, delete on table public.modules to authenticated;

-- Conteudo publicado so e arquivado; apagar so rascunho, que nenhum membro viu
-- (D54).
-- Trilhas: editores veem tudo; membros, as publicadas abertas ao seu vinculo
-- (mesmo bloqueadas, para o catalogo mostrar o motivo).
create policy learning_paths_select on public.learning_paths
for select to authenticated
using (
  public.is_content_editor()
  or (status = 'published' and public.current_membership() = any (allowed_memberships))
);
create policy learning_paths_insert on public.learning_paths
for insert to authenticated with check (public.is_content_editor());
create policy learning_paths_update on public.learning_paths
for update to authenticated
using (public.is_content_editor()) with check (public.is_content_editor());
create policy learning_paths_delete on public.learning_paths
for delete to authenticated using (public.is_content_editor() and status = 'draft');

create policy prerequisites_select on public.learning_path_prerequisites
for select to authenticated
using (
  public.is_content_editor()
  or exists (
    select 1 from public.learning_paths lp
    where lp.id = learning_path_id
      and lp.status = 'published'
      and public.current_membership() = any (lp.allowed_memberships)
  )
);
create policy prerequisites_insert on public.learning_path_prerequisites
for insert to authenticated with check (public.is_content_editor());
create policy prerequisites_delete on public.learning_path_prerequisites
for delete to authenticated using (public.is_content_editor());

-- Blocos e itens: membros so veem o publicado de trilha acessivel.
create policy blocks_select on public.blocks
for select to authenticated
using (
  public.is_content_editor()
  or (status = 'published' and public.can_access_path(learning_path_id))
);
create policy blocks_insert on public.blocks
for insert to authenticated with check (public.is_content_editor());
create policy blocks_update on public.blocks
for update to authenticated
using (public.is_content_editor()) with check (public.is_content_editor());
create policy blocks_delete on public.blocks
for delete to authenticated using (public.is_content_editor() and status = 'draft');

create policy modules_select on public.modules
for select to authenticated
using (
  public.is_content_editor()
  or (
    status = 'published'
    and exists (
      select 1 from public.blocks b
      where b.id = block_id and b.status = 'published'
        and public.can_access_path(b.learning_path_id)
    )
  )
);
create policy modules_insert on public.modules
for insert to authenticated with check (public.is_content_editor());
create policy modules_update on public.modules
for update to authenticated
using (public.is_content_editor()) with check (public.is_content_editor());
create policy modules_delete on public.modules
for delete to authenticated using (public.is_content_editor() and status = 'draft');

create policy items_select on public.items
for select to authenticated
using (
  public.is_content_editor()
  or (
    status = 'published'
    and public.item_parent_visible(block_id, module_id, learning_path_id)
  )
);
create policy items_insert on public.items
for insert to authenticated with check (public.is_content_editor());
create policy items_update on public.items
for update to authenticated
using (public.is_content_editor()) with check (public.is_content_editor());
create policy items_delete on public.items
for delete to authenticated using (public.is_content_editor() and status = 'draft');

-- Funcoes usadas pelas politicas e pelo catalogo.
revoke all on function public.current_membership() from public;
revoke all on function public.is_content_editor() from public;
revoke all on function public.is_path_completed(uuid, uuid) from public;
revoke all on function public.user_can_access_path(uuid, uuid) from public;
revoke all on function public.can_access_path(uuid) from public;
revoke all on function public.item_parent_visible(uuid, uuid, uuid) from public;
revoke all on function public.modules_guard() from public;
revoke all on function public.items_module_same_block() from public;
revoke all on function public.list_catalog() from public;
revoke all on function public.content_audit() from public;
revoke all on function public.content_status_guard() from public;
revoke all on function public.blocks_guard() from public;
revoke all on function public.items_guard() from public;
revoke all on function public.prerequisites_no_cycle() from public;

grant execute on function public.current_membership() to authenticated;
grant execute on function public.is_content_editor() to authenticated;
grant execute on function public.can_access_path(uuid) to authenticated;
grant execute on function public.item_parent_visible(uuid, uuid, uuid) to authenticated;
grant execute on function public.list_catalog() to authenticated;
-- is_path_completed e user_can_access_path sao internas (chamadas por funcoes
-- security definer); os gatilhos rodam no contexto da escrita.
