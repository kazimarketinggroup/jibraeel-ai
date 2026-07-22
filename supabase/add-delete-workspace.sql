-- =============================================================================
-- Let an owner delete their own workspace
-- =============================================================================
-- Run this in the Supabase SQL Editor.
--
-- The organizations table had policies for SELECT and UPDATE, plus a catch-all
-- for super admins — but nothing allowing an owner to DELETE. So the Danger
-- Zone action was silently blocked by RLS.
--
-- Deleting the organization cascades: profiles, clients, deals, tasks,
-- projects, invoices, calendar events, comments and activities all go with it.
-- =============================================================================

drop policy if exists "owners delete own org" on public.organizations;

create policy "owners delete own org"
  on public.organizations for delete to authenticated
  using (
    id = public.current_org_id()
    and public.is_owner()
  );

-- =============================================================================
-- Verify
-- =============================================================================
--   select policyname, cmd
--   from pg_policies
--   where schemaname = 'public' and tablename = 'organizations'
--   order by cmd;
--
-- You should now see a DELETE row alongside SELECT, UPDATE and ALL.
-- =============================================================================
