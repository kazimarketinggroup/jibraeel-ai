-- =============================================================================
-- FIX: admin seat count showing 0, and the seat limit not blocking
-- =============================================================================
-- Run this WHOLE file in the Supabase SQL Editor (Ctrl+A first — running only
-- a selected fragment is the most likely reason the previous fix didn't take).
--
-- It prints its own verification at the end. Read that output.
--
--
-- ROOT CAUSE 1 — "0 / 3" in the admin console
--
--   `admin_organizations` was declared WITH (security_invoker = true), so it
--   runs under the *caller's* permissions. A super admin has no row in
--   `profiles` (they live in `platform_admins`), so `current_org_id()` is
--   NULL for them, and the RLS policy on `profiles` matches nothing.
--   count(*) therefore returned 0 for every organization.
--
--   The count was never stale — it was being filtered away by RLS.
--
--
-- ROOT CAUSE 2 — invites not being blocked
--
--   `org_seats_used` and `org_can_add_seat` are correct (verified against the
--   live database: seats_used rose 1→2→3→4→5 and can_add_seat flipped false).
--   The BEFORE INSERT trigger simply wasn't attached to `invites`, so nothing
--   ever consulted them.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1. Seat accounting: active members + invitations not yet accepted
-- ---------------------------------------------------------------------------
create or replace function public.org_seats_used(p_org_id uuid)
returns int
language sql stable security definer set search_path = public
as $$
  select (
    (select count(*) from public.profiles
      where org_id = p_org_id and status <> 'suspended')
  + (select count(*) from public.invites
      where org_id = p_org_id
        and accepted_at is null
        and expires_at > now())
  )::int;
$$;


-- ---------------------------------------------------------------------------
-- 2. The plan's seat_limit is the ceiling
-- ---------------------------------------------------------------------------
create or replace function public.org_can_add_seat(p_org_id uuid)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare
  v_limit int;
begin
  select p.seat_limit into v_limit
  from public.subscriptions s
  join public.plans p on p.id = s.plan_id
  where s.org_id = p_org_id;

  -- No subscription, or an unlimited plan — nothing to enforce.
  if not found or v_limit is null then
    return true;
  end if;

  return public.org_seats_used(p_org_id) < v_limit;
end;
$$;


-- ---------------------------------------------------------------------------
-- 3. The guard, and the trigger that was missing
-- ---------------------------------------------------------------------------
create or replace function public.enforce_seat_limit()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_limit int;
  v_used  int;
begin
  if not public.org_can_add_seat(new.org_id) then
    select p.seat_limit into v_limit
    from public.subscriptions s
    join public.plans p on p.id = s.plan_id
    where s.org_id = new.org_id;

    v_used := public.org_seats_used(new.org_id);

    raise exception
      'Seat limit reached — your plan allows % seats and % are in use (members plus pending invites). Upgrade to invite more people.',
      v_limit, v_used
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists invites_seat_guard on public.invites;
create trigger invites_seat_guard
  before insert on public.invites
  for each row execute function public.enforce_seat_limit();


-- ---------------------------------------------------------------------------
-- 4. Let the admin console see real counts
--
-- SECURITY INVOKER made the view obey the caller's RLS, which hides every
-- profile from a super admin. SECURITY DEFINER runs it as the view's owner
-- instead. That's safe here: the view exposes counts and billing metadata
-- only — no client, deal, invoice or task data — and access is still gated,
-- because `is_super_admin()` is checked below.
-- ---------------------------------------------------------------------------
drop view if exists public.admin_organizations;

create view public.admin_organizations
with (security_invoker = false) as
select
  o.id,
  o.name,
  o.slug,
  o.status,
  o.industry,
  o.size,
  o.created_at,
  s.plan_id,
  p.name              as plan_name,
  s.status            as subscription_status,
  s.billing_interval,
  s.seats             as seats_purchased,
  p.seat_limit,
  s.trial_ends_at,
  s.current_period_end,
  -- Seats in use, split out so the console can show "5 / 3 (3 active + 2 pending)"
  (select count(*) from public.profiles pr
     where pr.org_id = o.id and pr.status <> 'suspended')                     as active_members,
  (select count(*) from public.invites iv
     where iv.org_id = o.id and iv.accepted_at is null and iv.expires_at > now()) as pending_invites,
  public.org_seats_used(o.id)                                                 as member_count,
  (select email from public.profiles pr
     where pr.org_id = o.id and pr.org_role = 'owner' limit 1)                as owner_email,
  (select coalesce(sum(bh.amount), 0) from public.billing_history bh
     where bh.org_id = o.id and bh.status = 'paid')                           as lifetime_value
from public.organizations o
left join public.subscriptions s on s.org_id = o.id
left join public.plans p on p.id = s.plan_id
-- Only platform staff, since the view now bypasses row-level security.
where public.is_super_admin();

revoke all on public.admin_organizations from anon, authenticated;
grant select on public.admin_organizations to authenticated;


-- Same treatment for the stats view, for the same reason.
drop view if exists public.admin_platform_stats;

create view public.admin_platform_stats
with (security_invoker = false) as
select
  (select count(*) from public.organizations)                                    as total_orgs,
  (select count(*) from public.organizations where status = 'active')            as active_orgs,
  (select count(*) from public.profiles)                                         as total_users,
  (select count(*) from public.subscriptions where status = 'trialing')          as trialing,
  (select count(*) from public.subscriptions where status = 'active')            as paying,
  (select count(*) from public.subscriptions where status = 'past_due')          as past_due,
  (select coalesce(sum(amount), 0) from public.billing_history where status = 'paid')  as lifetime_revenue,
  (select coalesce(sum(amount), 0) from public.billing_history
     where status = 'paid' and paid_at >= date_trunc('month', now()))            as revenue_this_month
where public.is_super_admin();

revoke all on public.admin_platform_stats from anon, authenticated;
grant select on public.admin_platform_stats to authenticated;


-- =============================================================================
-- 5. SELF-VERIFICATION — read this output
-- =============================================================================
do $$
declare
  v_trigger_count int;
  v_view_invoker  text;
  r               record;
begin
  select count(*) into v_trigger_count
  from pg_trigger
  where tgname = 'invites_seat_guard'
    and tgrelid = 'public.invites'::regclass
    and not tgisinternal;

  raise notice '';
  raise notice '=====================================================';
  if v_trigger_count = 1 then
    raise notice 'PASS  seat-limit trigger is attached to invites';
  else
    raise notice 'FAIL  seat-limit trigger is MISSING (found %)', v_trigger_count;
  end if;

  select coalesce(
           (select option_value
              from pg_options_to_table(c.reloptions)
             where option_name = 'security_invoker'),
           'false')
    into v_view_invoker
  from pg_class c
  where c.relname = 'admin_organizations' and c.relkind = 'v';

  if v_view_invoker = 'false' then
    raise notice 'PASS  admin_organizations bypasses RLS (counts will be real)';
  else
    raise notice 'FAIL  admin_organizations still security_invoker=%', v_view_invoker;
  end if;

  raise notice '-----------------------------------------------------';
  raise notice 'Seat usage per organization:';
  for r in
    select o.name,
           pl.seat_limit,
           public.org_seats_used(o.id) as used,
           public.org_can_add_seat(o.id) as can_invite
    from public.organizations o
    left join public.subscriptions s on s.org_id = o.id
    left join public.plans pl on pl.id = s.plan_id
    order by o.created_at
  loop
    raise notice '  % — % of % seats used, can invite: %',
      rpad(r.name, 22), r.used, coalesce(r.seat_limit::text, 'unlimited'), r.can_invite;
  end loop;
  raise notice '=====================================================';
  raise notice '';
end;
$$;


-- =============================================================================
-- 6. PROVE IT BLOCKS — run this separately, after the above
-- =============================================================================
-- Replace the name, then run. It should raise the seat-limit error and roll
-- back, leaving nothing behind.
--
--   begin;
--     insert into public.invites (org_id, email, org_role)
--     select id, 'seat-limit-test@example.com', 'employee'
--     from public.organizations where name = 'ATC';
--   rollback;
--
-- Expected:
--   ERROR:  Seat limit reached — your plan allows 3 seats and 5 are in use...
--
-- If it inserts without error, the trigger still isn't attached — check the
-- PASS/FAIL output from section 5.
-- =============================================================================
