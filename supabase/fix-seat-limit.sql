-- =============================================================================
-- FIX: seat limit wasn't blocking invites
-- =============================================================================
-- Run this in the Supabase SQL Editor.
--
-- WHAT WAS WRONG
--
-- 1. `org_can_add_seat` compared against `least(subscriptions.seats, seat_limit)`.
--    `seats` defaults to 1, so a Starter org (limit 3) was really being held to
--    1 — and since the owner already occupies that seat, every invite should
--    have failed. The plan's `seat_limit` is what customers are sold on, so
--    that alone is the ceiling; `seats` is a Stripe quantity, not a cap.
--
-- 2. Despite that, invites were going through — the guard wasn't firing at all.
--    The trigger is recreated below so it's definitely attached.
--
-- 3. `org_seats_used` counted profiles with `status <> 'suspended'`, which is
--    right, plus outstanding invites. Kept, and made explicit.
-- =============================================================================


-- 1. Seats in use: active members + invitations not yet accepted --------------
create or replace function public.org_seats_used(p_org_id uuid)
returns int
language sql stable security definer set search_path = public
as $$
  select (
    (select count(*) from public.profiles
      where org_id = p_org_id
        and status <> 'suspended')
  + (select count(*) from public.invites
      where org_id = p_org_id
        and accepted_at is null
        and expires_at > now())
  )::int;
$$;


-- 2. The plan's seat_limit is the ceiling ------------------------------------
create or replace function public.org_can_add_seat(p_org_id uuid)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare
  v_limit int;
  v_used  int;
begin
  select p.seat_limit
    into v_limit
  from public.subscriptions s
  join public.plans p on p.id = s.plan_id
  where s.org_id = p_org_id;

  -- No subscription yet, or an unlimited plan — nothing to enforce.
  if not found or v_limit is null then
    return true;
  end if;

  v_used := public.org_seats_used(p_org_id);
  return v_used < v_limit;
end;
$$;


-- 3. Reattach the guard ------------------------------------------------------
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


-- =============================================================================
-- Verify
-- =============================================================================
-- Check a specific organization:
--
--   select o.name,
--          p.seat_limit,
--          public.org_seats_used(o.id) as seats_used,
--          public.org_can_add_seat(o.id) as can_invite
--   from public.organizations o
--   join public.subscriptions s on s.org_id = o.id
--   join public.plans p on p.id = s.plan_id
--   order by o.created_at desc;
--
-- On Starter (3 seats) with an owner and two pending invites, `seats_used`
-- is 3 and `can_invite` is false — the next invite is rejected.
-- =============================================================================
