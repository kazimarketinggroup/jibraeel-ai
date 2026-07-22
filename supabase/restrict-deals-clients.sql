-- =============================================================================
-- Deals and clients become owner/admin only
-- =============================================================================
-- Run this WHOLE file in the Supabase SQL Editor (Ctrl+A first).
-- It verifies its own work and prints PASS/FAIL at the end.
--
-- WHY
--   Employees take no part in sales. The old policy let them read deals they
--   owned (`owner_id = auth.uid()`) — that assumption was wrong, so the
--   scoped read goes away entirely. Clients follow, since the client list
--   exists to support the pipeline.
--
--   With no SELECT policy for them, RLS denies by default: an employee's
--   query returns nothing at all, whatever route or API they come through.
--
--   `tasks.client_id` still points at a client, but an employee sees only
--   the id — never the client's name, contacts or notes.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1. Deals — drop the employee read, leave one admin/owner policy
-- ---------------------------------------------------------------------------
drop policy if exists "read deals I own or admin" on public.deals;
drop policy if exists "deals visible to owner or admin" on public.deals;
drop policy if exists "org admins manage deals" on public.deals;

create policy "org admins manage deals"
  on public.deals for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());


-- ---------------------------------------------------------------------------
-- 2. Clients — same treatment
-- ---------------------------------------------------------------------------
drop policy if exists "read clients in my org" on public.clients;
drop policy if exists "clients readable by authenticated" on public.clients;
drop policy if exists "org admins manage clients" on public.clients;

create policy "org admins manage clients"
  on public.clients for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());


-- =============================================================================
-- 3. SELF-VERIFICATION
-- =============================================================================
do $$
declare
  r          record;
  v_deals    int;
  v_clients  int;
  v_pass     boolean := true;
begin
  select count(*) into v_deals
  from pg_policies where schemaname = 'public' and tablename = 'deals';

  select count(*) into v_clients
  from pg_policies where schemaname = 'public' and tablename = 'clients';

  raise notice '';
  raise notice '=====================================================';

  if v_deals = 1 then
    raise notice 'PASS  deals has exactly 1 policy (admins only)';
  else
    raise notice 'FAIL  deals has % policies — expected 1', v_deals;
    v_pass := false;
  end if;

  if v_clients = 1 then
    raise notice 'PASS  clients has exactly 1 policy (admins only)';
  else
    raise notice 'FAIL  clients has % policies — expected 1', v_clients;
    v_pass := false;
  end if;

  raise notice '-----------------------------------------------------';
  raise notice 'Remaining policies:';
  for r in
    select tablename, policyname, cmd
    from pg_policies
    where schemaname = 'public' and tablename in ('deals', 'clients')
    order by tablename, policyname
  loop
    raise notice '  %  %  (%)', rpad(r.tablename, 10), rpad(r.policyname, 28), r.cmd;
  end loop;

  raise notice '=====================================================';
  if v_pass then
    raise notice 'Employees can no longer read deals or clients.';
  else
    raise notice 'Something did not apply — re-run the whole file.';
  end if;
  raise notice '';
end;
$$;
