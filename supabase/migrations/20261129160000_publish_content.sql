-- D63: publicar um nivel publica junto os rascunhos que estao dentro dele.
-- Conteudo arquivado (e o que esta dentro dele) nao e tocado. As duas funcoes
-- rodam com os direitos de quem chama: RLS e gatilhos continuam valendo.

-- Rascunhos que seriam publicados junto com o alvo. O proprio alvo nao entra, e
-- o status dele nao filtra o que esta dentro (pode estar sendo republicado).
create or replace function public.content_drafts_under(p_kind text, p_id uuid)
returns table (kind text, id uuid, title text, item_type public.item_type)
language sql
stable
security invoker
set search_path = ''
as $$
  with scope_blocks as (
    select b.id, b.title, b.status, b.sort_order
    from public.blocks b
    where (p_kind = 'path' and b.learning_path_id = p_id)
       or (p_kind = 'block' and b.id = p_id)
  ),
  open_blocks as (
    select s.id from scope_blocks s
    where p_kind = 'block' or s.status <> 'archived'
  ),
  scope_modules as (
    select m.id, m.title, m.status, m.sort_order
    from public.modules m
    where (p_kind = 'module' and m.id = p_id)
       or (p_kind in ('path', 'block') and m.block_id in (select o.id from open_blocks o))
  ),
  open_modules as (
    select s.id from scope_modules s
    where p_kind = 'module' or s.status <> 'archived'
  ),
  drafts as (
    select 1 as level, 'block'::text as kind, b.id, b.title,
      null::public.item_type as item_type, b.sort_order
    from scope_blocks b
    where p_kind = 'path' and b.status = 'draft'
    union all
    select 2, 'module', m.id, m.title, null::public.item_type, m.sort_order
    from scope_modules m
    where p_kind in ('path', 'block') and m.status = 'draft'
    union all
    select 3, 'item', i.id, i.title, i.item_type, i.sort_order
    from public.items i
    where i.status = 'draft'
      and (
        (p_kind = 'path' and i.learning_path_id = p_id)
        or (
          p_kind in ('path', 'block')
          and i.block_id in (select o.id from open_blocks o)
          and (i.module_id is null or i.module_id in (select o.id from open_modules o))
        )
        or (p_kind = 'module' and i.module_id = p_id)
      )
  )
  select d.kind, d.id, d.title, d.item_type
  from drafts d
  order by d.level, d.sort_order, d.title;
$$;

-- Publica (ou republica) o alvo e os rascunhos de dentro, em uma transacao.
-- Em alvo ja publicado, serve de "publicar tudo". Devolve quantos mudaram.
create or replace function public.publish_content(p_kind text, p_id uuid)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_blocks uuid[];
  v_modules uuid[];
  v_items uuid[];
  v_found boolean;
  v_rows integer;
  v_total integer := 0;
begin
  if not public.is_content_editor() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_id is null or p_kind is null
    or p_kind not in ('path', 'block', 'module', 'item') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  v_found := case p_kind
    when 'path' then exists (select 1 from public.learning_paths where id = p_id)
    when 'block' then exists (select 1 from public.blocks where id = p_id)
    when 'module' then exists (select 1 from public.modules where id = p_id)
    else exists (select 1 from public.items where id = p_id)
  end;
  if not v_found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  select
    coalesce(array_agg(d.id) filter (where d.kind = 'block'), '{}'),
    coalesce(array_agg(d.id) filter (where d.kind = 'module'), '{}'),
    coalesce(array_agg(d.id) filter (where d.kind = 'item'), '{}')
  into v_blocks, v_modules, v_items
  from public.content_drafts_under(p_kind, p_id) d;

  if p_kind = 'path' then
    update public.learning_paths set status = 'published'
    where id = p_id and status <> 'published';
  elsif p_kind = 'block' then
    update public.blocks set status = 'published'
    where id = p_id and status <> 'published';
  elsif p_kind = 'module' then
    update public.modules set status = 'published'
    where id = p_id and status <> 'published';
  else
    update public.items set status = 'published'
    where id = p_id and status <> 'published';
  end if;
  get diagnostics v_rows = row_count;
  v_total := v_total + v_rows;

  update public.blocks set status = 'published' where id = any (v_blocks);
  get diagnostics v_rows = row_count;
  v_total := v_total + v_rows;

  update public.modules set status = 'published' where id = any (v_modules);
  get diagnostics v_rows = row_count;
  v_total := v_total + v_rows;

  update public.items set status = 'published' where id = any (v_items);
  get diagnostics v_rows = row_count;
  return v_total + v_rows;
end;
$$;

revoke all on function public.content_drafts_under(text, uuid) from public;
revoke all on function public.publish_content(text, uuid) from public;
grant execute on function public.content_drafts_under(text, uuid) to authenticated;
grant execute on function public.publish_content(text, uuid) to authenticated;
