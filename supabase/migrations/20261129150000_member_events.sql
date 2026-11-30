-- Fase 3e: o membro ve o proprio evento de acompanhamento e os prazos (D50, D59).
-- So os eventos em que a pessoa esta designada; nunca quem mais esta neles.

-- Por trilha, o evento que vale para a pessoa da sessao: o que esta em
-- andamento ou, se nao houver, o proximo. Concluidos e encerrados nao entram.
create or replace function public.my_current_events()
returns table (
  learning_path_id uuid,
  event_id uuid,
  name text,
  starts_on date,
  ends_on date,
  block_dues jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct on (e.learning_path_id)
    e.learning_path_id,
    e.id,
    e.name,
    e.starts_on,
    e.ends_on,
    coalesce(
      (
        select jsonb_object_agg(b.block_id, b.due_on)
        from public.path_event_blocks b
        where b.event_id = e.id
      ),
      '{}'::jsonb
    )
  from public.path_events e
  join public.path_event_members m
    on m.event_id = e.id
   and m.user_id = auth.uid()
   and m.removed_at is null
  where public.is_user_active(auth.uid())
    and e.closed_on is null
    and e.ends_on >= public.today_sao_paulo()
  order by
    e.learning_path_id,
    (e.starts_on <= public.today_sao_paulo()) desc,
    e.starts_on;
$$;

revoke all on function public.my_current_events() from public;
grant execute on function public.my_current_events() to authenticated;
