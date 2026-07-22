-- =============================================================================
-- FIX: account creation failing at signup
-- =============================================================================
-- Run this in the Supabase SQL Editor. It replaces two functions — no data is
-- touched and nothing is dropped.
--
-- WHAT WAS WRONG
--
-- 1. `stamp_org_id` (a BEFORE INSERT trigger on activities, notifications and
--    the rest) fills in org_id from `current_org_id()`, which reads
--    `auth.uid()`. During signup there is no authenticated user yet, so it
--    returned NULL — and `activities.org_id` is NOT NULL. The insert raised an
--    exception, the whole transaction rolled back, and the auth user was never
--    created. That's why nothing appeared in Authentication → Users.
--
-- 2. Any error inside `handle_new_user` takes the signup down with it. A
--    signup should not fail because a nice-to-have activity row didn't write.
--
-- THE FIX
--   • `stamp_org_id` leaves an explicitly-provided org_id alone.
--   • `handle_new_user` passes org_id explicitly and wraps the non-essential
--     work so a failure there can't block account creation.
-- =============================================================================


-- 1. Only fill in org_id when the caller didn't supply one -------------------
create or replace function public.stamp_org_id()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  -- A trigger running during signup already knows the org and passes it in;
  -- only look it up from the session when it's genuinely missing.
  if new.org_id is null then
    new.org_id := public.current_org_id();
  end if;
  return new;
end;
$$;


-- 2. Make signup resilient ---------------------------------------------------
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

  -- (a) KMG platform staff — no organization at all.
  if coalesce(new.raw_user_meta_data->>'platform_admin', 'false') = 'true' then
    insert into public.platform_admins (id, email, name)
    values (new.id, new.email, v_name)
    on conflict (id) do nothing;
    return new;
  end if;

  -- Already has a profile (re-run, or a provider linking a second identity).
  if exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;

  -- (b) Joining an existing organization by invite token.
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

    -- Logging the join is a nicety; never let it break the signup.
    begin
      insert into public.activities (org_id, type, actor_id, actor_name, message)
      values (v_invite.org_id, 'member_joined', new.id, v_name, 'joined the workspace');
    exception when others then
      null;
    end;

    return new;
  end if;

  -- (c) Nobody invited them — a new customer. Create the organization, start
  --     a 14-day Starter trial, and make them the owner.
  insert into public.organizations (name)
  values (coalesce(v_company, v_name || '''s workspace'))
  returning id into v_org_id;

  begin
    insert into public.subscriptions (org_id, plan_id, status)
    values (v_org_id, 'starter', 'trialing');
  exception when others then
    -- A missing plan row shouldn't stop someone signing up.
    null;
  end;

  insert into public.profiles (id, org_id, email, name, avatar_url, org_role)
  values (new.id, v_org_id, new.email, v_name, v_avatar, 'owner');

  return new;
exception
  when others then
    -- Last resort: never block account creation. Log it and let them in with
    -- a bare profile; onboarding fills in the rest.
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


-- 3. Confirm it's wired up ---------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =============================================================================
-- CHECK IT WORKED
-- =============================================================================
-- After running this, sign up through the app, then:
--
--   select u.email, p.org_role, o.name as org, s.status
--   from auth.users u
--   left join public.profiles p on p.id = u.id
--   left join public.organizations o on o.id = p.org_id
--   left join public.subscriptions s on s.org_id = o.id
--   order by u.created_at desc
--   limit 5;
--
-- You should see the new account with org_role = 'owner' and status =
-- 'trialing'.
-- =============================================================================
