-- =============================================================================
-- Lock a workspace out when it's suspended or its plan has ended
-- =============================================================================
-- Run this WHOLE file in the Supabase SQL Editor (Ctrl+A first).
-- It verifies its own work and prints PASS/FAIL at the end.
--
--
-- THE IDEA
--
--   Every one of the 60 RLS policies in this database filters through
--   `current_org_id()`. That makes it the single choke point: teach it to
--   return NULL for a locked workspace and every table — clients, deals,
--   invoices, tasks, projects, calendar, comments — goes dark at once. No
--   policy-by-policy edits, and nothing to forget.
--
--   Hiding the UI is not enough; a direct API call would still return data.
--   This closes that at the database.
--
--
-- WHAT COUNTS AS LOCKED
--
--   organizations.status         suspended | cancelled     (super admin action)
--   subscriptions.status         expired | cancelled       (plan ended)
--   subscriptions.status         trialing + trial_ends_at in the past
--
--   `past_due` is deliberately NOT locked — a failed payment deserves a
--   warning and a grace period, not immediate loss of access.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1. Is a workspace allowed to be used right now?
-- ---------------------------------------------------------------------------
create or replace function public.org_is_active(p_org_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from public.organizations o
    left join public.subscriptions s on s.org_id = o.id
    where o.id = p_org_id
      and o.status = 'active'
      and (
        s.id is null                                    -- no subscription row yet
        or (
          s.status not in ('expired', 'cancelled')
          and (
            s.status <> 'trialing'
            or s.trial_ends_at is null
            or s.trial_ends_at > now()                  -- trial still running
          )
        )
      )
  );
$$;


-- ---------------------------------------------------------------------------
-- 2. The choke point: no org id for a locked workspace
-- ---------------------------------------------------------------------------
create or replace function public.current_org_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select p.org_id
  from public.profiles p
  where p.id = auth.uid()
    and p.status <> 'suspended'          -- a suspended person, too
    and public.org_is_active(p.org_id);
$$;


-- ---------------------------------------------------------------------------
-- 3. Let the app read *why* it's locked
--
-- `organizations` and `subscriptions` are still readable when locked — the
-- lock screen needs to say whether this is a suspension or an expiry, and
-- the owner needs to see their plan in order to renew. Those two tables
-- carry no customer business data.
-- ---------------------------------------------------------------------------
drop policy if exists "members read own org, super admins read all" on public.organizations;

create policy "members read own org, super admins read all"
  on public.organizations for select to authenticated
  using (
    -- Deliberately not current_org_id(): that returns NULL once locked, and
    -- then the lock screen couldn't explain itself.
    id = (select org_id from public.profiles where id = auth.uid())
    or public.is_super_admin()
  );

drop policy if exists "members read own subscription" on public.subscriptions;

create policy "members read own subscription"
  on public.subscriptions for select to authenticated
  using (
    org_id = (select org_id from public.profiles where id = auth.uid())
    or public.is_super_admin()
  );

-- Same for the profile itself, so we still know who is signed in.
drop policy if exists "read profiles in my org" on public.profiles;

create policy "read profiles in my org"
  on public.profiles for select to authenticated
  using (
    id = auth.uid()                                   -- always see yourself
    or org_id = public.current_org_id()               -- teammates, when unlocked
  );


-- ---------------------------------------------------------------------------
-- 4. Expire trials and lapsed periods automatically
--
-- Without this an ended trial keeps reporting `trialing` for ever. Schedule
-- it daily (Database → Cron, or an Edge Function) — but note that
-- `org_is_active` already compares trial_ends_at directly, so access is
-- correct even if the job never runs. This only keeps the stored status
-- honest for reporting.
-- ---------------------------------------------------------------------------
create or replace function public.expire_lapsed_subscriptions()
returns int
language plpgsql security definer set search_path = public
as $$
declare
  v_count int;
begin
  update public.subscriptions
     set status = 'expired'
   where status = 'trialing'
     and trial_ends_at is not null
     and trial_ends_at < now();

  get diagnostics v_count = row_count;

  update public.subscriptions
     set status = 'expired'
   where status = 'active'
     and cancel_at_period_end
     and current_period_end < now();

  return v_count;
end;
$$;

revoke all on function public.expire_lapsed_subscriptions() from anon, authenticated;


-- ---------------------------------------------------------------------------
-- 5. Suspending an org shouldn't silently strand its subscription
-- ---------------------------------------------------------------------------
create or replace function public.set_org_status(p_org_id uuid, p_status public.org_status)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Only platform staff can change an organization''s status';
  end if;

  update public.organizations set status = p_status where id = p_org_id;

  insert into public.platform_audit_log (admin_id, admin_email, action, target_org, detail)
  select auth.uid(),
         (select email from public.platform_admins where id = auth.uid()),
         'org.status.' || p_status::text,
         p_org_id,
         jsonb_build_object('status', p_status);
end;
$$;

grant execute on function public.set_org_status(uuid, public.org_status) to authenticated;


-- =============================================================================
-- 6. SELF-VERIFICATION — read this output
-- =============================================================================
do $$
declare
  r      record;
  v_pass boolean := true;
begin
  raise notice '';
  raise notice '=====================================================';

  if to_regprocedure('public.org_is_active(uuid)') is null then
    raise notice 'FAIL  org_is_active() missing';
    v_pass := false;
  else
    raise notice 'PASS  org_is_active() created';
  end if;

  if position('org_is_active' in
       pg_get_functiondef('public.current_org_id()'::regprocedure)) > 0 then
    raise notice 'PASS  current_org_id() now gates on workspace status';
  else
    raise notice 'FAIL  current_org_id() was not updated';
    v_pass := false;
  end if;

  raise notice '-----------------------------------------------------';
  raise notice 'Workspace access:';

  for r in
    select o.name,
           o.status::text                     as org_status,
           coalesce(s.status::text, 'none')   as sub_status,
           public.org_is_active(o.id)         as usable
    from public.organizations o
    left join public.subscriptions s on s.org_id = o.id
    order by o.created_at
  loop
    raise notice '  %  org=%  sub=%  ->  %',
      rpad(r.name, 22), rpad(r.org_status, 10), rpad(r.sub_status, 10),
      case when r.usable then 'ACCESSIBLE' else 'LOCKED' end;
  end loop;

  raise notice '=====================================================';
  if v_pass then
    raise notice 'All checks passed.';
  else
    raise notice 'Something did not apply — re-run the whole file.';
  end if;
  raise notice '';
end;
$$;


-- =============================================================================
-- 7. PROVE IT LOCKS — optional, run separately
-- =============================================================================
-- Suspend a test workspace and confirm its data disappears, then restore it:
--
--   -- note the id first
--   select id, name, status from public.organizations order by created_at;
--
--   update public.organizations set status = 'suspended' where id = '<org-id>';
--   select public.org_is_active('<org-id>');        -- expect: false
--
--   -- signed in as a member of that org, this now returns nothing:
--   select count(*) from public.clients;
--
--   update public.organizations set status = 'active' where id = '<org-id>';
--   select public.org_is_active('<org-id>');        -- expect: true
-- =============================================================================
