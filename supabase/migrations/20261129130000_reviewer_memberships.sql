-- D61: responsaveis tecnicos acessam a tela de Usuarios (lista com e-mail) e
-- alteram o vinculo de contas com papel member. Papel, desativacao, reativacao
-- e convites continuam so com a gerencia (change_user_role e set_user_disabled
-- nao mudam).

-- Lista de usuarios: mesma logica de 20261119120000_membership, aberta a reviewer.
create or replace function public.list_users_for_admin()
returns table (
  id uuid,
  email text,
  display_name text,
  role public.user_role,
  membership public.membership,
  activated_at timestamptz,
  disabled_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role_at_least('reviewer') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    u.email::text,
    p.display_name,
    p.role,
    p.membership,
    p.activated_at,
    p.disabled_at
  from public.profiles p
  join auth.users u on u.id = p.id
  order by p.created_at;
end;
$$;

-- Vinculo: mesma logica de 20261129120000_membership_member_only, aberta a
-- reviewer. Continua restrita a contas member e ninguem altera o proprio.
create or replace function public.set_user_membership(
  p_user_id uuid,
  p_membership public.membership
)
returns public.membership
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target public.profiles%rowtype;
begin
  if not public.has_role_at_least('reviewer') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_user_id is null or p_membership is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'cannot_change_own_membership' using errcode = 'P0001';
  end if;

  select * into v_target
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;
  if v_target.activated_at is null then
    raise exception 'user_not_activated' using errcode = 'P0001';
  end if;
  if v_target.role <> 'member' then
    raise exception 'membership_only_for_members' using errcode = 'P0001';
  end if;
  if v_target.membership = p_membership then
    return p_membership;
  end if;

  update public.profiles
  set membership = p_membership
  where id = p_user_id;

  insert into public.account_events (user_id, event_type, old_value, new_value, actor_id)
  values (
    p_user_id,
    'membership_changed',
    v_target.membership::text,
    p_membership::text,
    auth.uid()
  );

  return p_membership;
end;
$$;
