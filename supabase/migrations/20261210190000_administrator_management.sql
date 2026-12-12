create table if not exists public.administrator_invitations (
  email text primary key,
  invited_by uuid references auth.users(id) on delete set null,
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  revoked_at timestamptz
);

alter table public.administrator_invitations enable row level security;

revoke all on public.administrator_invitations from anon, authenticated;
grant select on public.administrator_invitations to authenticated;

drop policy if exists "Administrators read administrator invitations" on public.administrator_invitations;
create policy "Administrators read administrator invitations"
  on public.administrator_invitations for select
  to authenticated
  using (public.is_administrator());

create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or current_user = 'postgres' then
    return new;
  end if;
  if new.role is distinct from old.role then
    raise exception 'Administrator roles may only be changed through the authorised management function';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_role_guard on public.profiles;
create trigger profiles_role_guard
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(new.email, '')));
  v_role text := 'customer';
  v_revoke_role boolean := false;
begin
  if tg_op = 'UPDATE' then
    v_revoke_role := old.email is distinct from new.email
      or (old.email_confirmed_at is not null and new.email_confirmed_at is null);
  end if;

  if new.email_confirmed_at is not null and (
    v_email = 'praisejahayodeji@gmail.com'
    or exists (
      select 1
      from public.administrator_invitations
      where email = v_email
        and accepted_at is null
        and revoked_at is null
    )
  ) then
    v_role := 'administrator';
  end if;

  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    v_email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    v_role
  )
  on conflict (id) do update
  set email = excluded.email,
      role = case
        when excluded.role = 'administrator' then 'administrator'
        when v_revoke_role then 'customer'
        else public.profiles.role
      end;

  update public.administrator_invitations
  set accepted_at = now()
  where email = v_email
    and accepted_at is null
    and revoked_at is null
    and new.email_confirmed_at is not null;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.handle_new_user();

update public.profiles profile
set role = case
      when auth_user.email_confirmed_at is not null then 'administrator'
      else 'customer'
    end,
    updated_at = now()
from auth.users auth_user
where auth_user.id = profile.id
  and lower(trim(coalesce(auth_user.email, ''))) = 'praisejahayodeji@gmail.com';

create or replace function public.list_administrators()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_administrators jsonb;
  v_invitations jsonb;
  v_primary_exists boolean;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', p.id,
      'email', lower(trim(p.email)),
      'fullName', p.full_name,
      'status', case
        when lower(trim(p.email)) = 'praisejahayodeji@gmail.com' then 'primary'
        else 'active'
      end,
      'createdAt', p.created_at
    )
    order by lower(trim(p.email)) = 'praisejahayodeji@gmail.com' desc, lower(trim(p.email))
  ), '[]'::jsonb)
  into v_administrators
  from public.profiles p
  where p.role = 'administrator';

  select exists (
    select 1
    from public.profiles
    where role = 'administrator'
      and lower(trim(email)) = 'praisejahayodeji@gmail.com'
  ) into v_primary_exists;

  if not v_primary_exists then
    v_administrators := v_administrators || jsonb_build_array(
      jsonb_build_object(
        'id', null,
        'email', 'praisejahayodeji@gmail.com',
        'fullName', '',
        'status', 'pending_registration',
        'createdAt', null
      )
    );
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'email', lower(trim(i.email)),
      'status', case
        when i.revoked_at is not null then 'revoked'
        when i.accepted_at is not null then 'accepted'
        else 'pending'
      end,
      'invitedAt', i.invited_at,
      'acceptedAt', i.accepted_at,
      'revokedAt', i.revoked_at
    )
    order by i.invited_at desc
  ), '[]'::jsonb)
  into v_invitations
  from public.administrator_invitations i;

  return jsonb_build_object(
    'administrators', v_administrators,
    'invitations', v_invitations
  );
end;
$$;

create or replace function public.manage_administrator(
  p_email text,
  p_inviter_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_profile public.profiles%rowtype;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required';
  end if;
  if v_email = '' or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'A valid administrator email is required';
  end if;
  if not exists (
    select 1
    from public.profiles
    where id = p_inviter_id and role = 'administrator'
  ) then
    raise exception 'Administrator access required';
  end if;

  select * into v_profile
  from public.profiles
  where lower(trim(email)) = v_email
    and exists (
      select 1 from auth.users auth_user
      where auth_user.id = public.profiles.id
        and auth_user.email_confirmed_at is not null
    )
  limit 1;

  if found then
    update public.profiles
    set role = 'administrator',
        updated_at = now()
    where id = v_profile.id;

    insert into public.administrator_invitations (
      email, invited_by, accepted_at, revoked_at
    )
    values (v_email, p_inviter_id, now(), null)
    on conflict (email) do update
    set accepted_at = now(),
        revoked_at = null,
        invited_by = excluded.invited_by,
        invited_at = now();

    return jsonb_build_object(
      'email', v_email,
      'status', 'active'
    );
  end if;

  insert into public.administrator_invitations (
    email, invited_by, accepted_at, revoked_at
  )
  values (v_email, p_inviter_id, null, null)
  on conflict (email) do update
  set accepted_at = null,
      revoked_at = null,
      invited_by = excluded.invited_by,
      invited_at = now();

  return jsonb_build_object(
    'email', v_email,
    'status', 'pending'
  );
end;
$$;

create or replace function public.revoke_administrator(
  p_email text,
  p_reviewer_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required';
  end if;
  if not exists (
    select 1
    from public.profiles
    where id = p_reviewer_id and role = 'administrator'
  ) then
    raise exception 'Administrator access required';
  end if;
  if v_email = 'praisejahayodeji@gmail.com' then
    raise exception 'The primary administrator cannot be removed';
  end if;
  if lower(trim(coalesce((select email from public.profiles where id = p_reviewer_id), ''))) = v_email then
    raise exception 'An administrator cannot revoke their own access';
  end if;

  update public.profiles
  set role = 'customer',
      updated_at = now()
  where lower(trim(email)) = v_email
    and role = 'administrator';

  update public.administrator_invitations
  set revoked_at = now(),
      accepted_at = null
  where email = v_email
    and revoked_at is null;

  return jsonb_build_object(
    'email', v_email,
    'status', 'revoked'
  );
end;
$$;

revoke all on function public.list_administrators() from public, anon, authenticated;
revoke all on function public.manage_administrator(text, uuid) from public, anon, authenticated;
revoke all on function public.revoke_administrator(text, uuid) from public, anon, authenticated;
grant execute on function public.list_administrators() to service_role;
grant execute on function public.manage_administrator(text, uuid) to service_role;
grant execute on function public.revoke_administrator(text, uuid) to service_role;
