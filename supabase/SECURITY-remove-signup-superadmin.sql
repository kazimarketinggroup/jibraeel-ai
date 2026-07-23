-- =============================================================================
-- SECURITY FIX — signup can never grant super admin
-- =============================================================================
-- Run this WHOLE file in the Supabase SQL editor (Ctrl+A first). It verifies
-- its own work and prints PASS/FAIL at the end.
--
-- THE HOLE
--   handle_new_user() promoted the signer to platform staff whenever the
--   signup metadata carried  platform_admin = 'true':
--
--       if new.raw_user_meta_data->>'platform_admin' = 'true' then
--         insert into platform_admins ...
--
--   raw_user_meta_data is entirely CLIENT-CONTROLLED. Anyone can call the
--   public /auth/v1/signup endpoint directly (bypassing our UI) with that
--   flag and self-promote to super admin. Proven live: a crafted signup got a
--   platform_admins row.
--
-- THE RULE
--   Normal signup must NEVER touch platform_admins, under any input. The only
--   valid ways to become a super admin are:
--     1. the manual, one-time bootstrap SQL at the bottom of schema.sql, and
--     2. an existing super admin promoting someone through the console.
--   Neither goes through this trigger. So the branch is deleted outright.
--
-- Everything else in the trigger (invite join, new-org owner, avatar, the
-- resilient fallback) is preserved exactly.
-- =============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_invite   public.invites%rowtype;
  v_org_id   uuid;
  v_name     text;
  v_company  text;
  v_token    text;
  v_avatar   text;
begin
  v_name := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'name', ''),
    split_part(new.email, '@', 1)
  );
  v_token   := nullif(new.raw_user_meta_data->>'invite_token', '');
  v_company := nullif(new.raw_user_meta_data->>'company_name', '');
  v_avatar  := coalesce(
    nullif(new.raw_user_meta_data->>'avatar_url', ''),
    nullif(new.raw_user_meta_data->>'picture', '')
  );

  -- NOTE: there is deliberately NO platform_admin branch here. Super admin is
  -- never granted from signup metadata — that was a privilege-escalation hole.
  -- Platform staff are created only by the manual bootstrap SQL or the promote
  -- feature, both outside this trigger.

  -- Already has a profile (re-run, or a provider linking a second identity).
  if exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;

  -- (a) Joining an existing organization by invite token.
  if v_token is not null then
    select * into v_invite
    from public.invites
    where token = v_token
      and accepted_at is null
      and expires_at > now()
    limit 1;
  end if;

  -- Otherwise match a pending invite on their email address.
  if v_invite.id is null then
    select * into v_invite
    from public.invites
    where lower(email) = lower(new.email)
      and accepted_at is null
      and expires_at > now()
    order by created_at desc
    limit 1;
  end if;

  if v_invite.id is not null then
    insert into public.profiles (id, org_id, email, name, avatar_url, org_role)
    values (new.id, v_invite.org_id, new.email, v_name, v_avatar, v_invite.org_role);

    update public.invites set accepted_at = now() where id = v_invite.id;

    begin
      insert into public.activities (org_id, type, actor_id, actor_name, message)
      values (v_invite.org_id, 'member_joined', new.id, v_name, 'joined the workspace');
    exception when others then
      null;
    end;

    return new;
  end if;

  -- (b) Nobody invited them — a new customer. Create the organization, start
  --     a 14-day Starter trial, and make them the OWNER (never staff).
  insert into public.organizations (name)
  values (coalesce(v_company, v_name || '''s workspace'))
  returning id into v_org_id;

  begin
    insert into public.subscriptions (org_id, plan_id, status)
    values (v_org_id, 'starter', 'trialing');
  exception when others then
    null;
  end;

  insert into public.profiles (id, org_id, email, name, avatar_url, org_role)
  values (new.id, v_org_id, new.email, v_name, v_avatar, 'owner');

  return new;
exception
  when others then
    raise warning 'handle_new_user failed for %: %', new.email, sqlerrm;
    begin
      if not exists (select 1 from public.profiles where id = new.id) then
        insert into public.organizations (name)
        values (coalesce(v_company, v_name || '''s workspace'))
        returning id into v_org_id;

        insert into public.profiles (id, org_id, email, name, org_role)
        values (new.id, v_org_id, new.email, v_name, 'owner');
      end if;
    exception when others then
      null;
    end;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =============================================================================
-- SELF-VERIFICATION
-- =============================================================================
do $$
declare
  v_src  text;
  v_pass boolean := true;
begin
  select pg_get_functiondef('public.handle_new_user()'::regprocedure) into v_src;

  raise notice '';
  raise notice '=====================================================';

  -- The function body must no longer reference the platform_admin metadata key
  -- nor insert into platform_admins.
  if position('platform_admin' in v_src) = 0 then
    raise notice 'PASS  handle_new_user no longer references platform_admin metadata';
  else
    raise notice 'FAIL  handle_new_user still references platform_admin — signup can still self-promote';
    v_pass := false;
  end if;

  if position('into public.platform_admins' in v_src) = 0
     and position('into platform_admins' in v_src) = 0 then
    raise notice 'PASS  handle_new_user never inserts into platform_admins';
  else
    raise notice 'FAIL  handle_new_user still inserts into platform_admins';
    v_pass := false;
  end if;

  raise notice '-----------------------------------------------------';
  if v_pass then
    raise notice 'Signup can no longer create a super admin. Safe.';
  else
    raise notice 'NOT SAFE — re-run the whole file.';
  end if;
  raise notice '=====================================================';
  raise notice '';
end;
$$;
