-- D58: somente o papel member tem vinculo a escolher; responsavel tecnico e
-- gerencia sao sempre efetivados. Substitui, nesse ponto, o "vinculo
-- independente do papel" de 20261119120000_membership (D44, D51).

-- 1. Corrige dados existentes. A correcao das contas fica no historico, sem
-- autor (acao do sistema). Convites tambem sao ajustados, inclusive os ja
-- usados, para que a restricao valha para todas as linhas.
insert into public.account_events (user_id, event_type, old_value, new_value, actor_id)
select p.id, 'membership_changed', p.membership::text, 'efetivado', null
from public.profiles p
where p.role <> 'member' and p.membership <> 'efetivado';

update public.profiles
set membership = 'efetivado'
where role <> 'member' and membership <> 'efetivado';

update public.invitations
set membership = 'efetivado'
where role <> 'member' and membership <> 'efetivado';

-- 2. Qualquer escrita (convite, consumo, mudanca de papel, scripts) resulta em
-- vinculo coerente com o papel.
create or replace function public.enforce_membership_by_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role <> 'member' then
    new.membership := 'efetivado';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_membership_by_role() from public;

create trigger profiles_membership_by_role
before insert or update on public.profiles
for each row execute function public.enforce_membership_by_role();

create trigger invitations_membership_by_role
before insert or update on public.invitations
for each row execute function public.enforce_membership_by_role();

-- 3. Invariante explicita, caso o gatilho seja removido ou desligado.
alter table public.profiles
  add constraint profiles_membership_by_role
  check (role = 'member' or membership = 'efetivado');

alter table public.invitations
  add constraint invitations_membership_by_role
  check (role = 'member' or membership = 'efetivado');

-- 4. A promocao de um trainee efetiva a conta e registra os dois eventos.
-- Mesma logica de 20261103120000_account_management, acrescida do vinculo.
-- O rebaixamento a member mantem efetivado; a gerencia ajusta, se precisar.
create or replace function public.change_user_role(
  p_user_id uuid,
  p_role public.user_role
)
returns public.user_role
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target public.profiles%rowtype;
begin
  if not public.has_role_at_least('manager') then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_user_id is null or p_role is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'cannot_change_own_role' using errcode = 'P0001';
  end if;

  perform public.lock_managers_and_authorize();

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
  if v_target.role = p_role then
    return p_role;
  end if;

  if v_target.role = 'manager'
    and public.other_active_managers(p_user_id) < 1 then
    raise exception 'last_manager' using errcode = 'P0001';
  end if;

  update public.profiles
  set role = p_role
  where id = p_user_id;

  insert into public.account_events (user_id, event_type, old_value, new_value, actor_id)
  values (p_user_id, 'role_changed', v_target.role::text, p_role::text, auth.uid());

  if p_role <> 'member' and v_target.membership <> 'efetivado' then
    insert into public.account_events (user_id, event_type, old_value, new_value, actor_id)
    values (
      p_user_id,
      'membership_changed',
      v_target.membership::text,
      'efetivado',
      auth.uid()
    );
  end if;

  return p_role;
end;
$$;

-- 5. A gerencia so altera o vinculo de contas com papel member.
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
  if not public.has_role_at_least('manager') then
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
