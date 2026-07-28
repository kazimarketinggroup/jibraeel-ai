-- =============================================================================
-- Chat: ensure the INSERT policies exist (isolated patch)
-- =============================================================================
-- Diagnosis: notes and proposals INSERT fine for an org owner with the same
-- `org_id = current_org_id()` check, but conversations INSERT returns 403 —
-- which only happens if the conversations INSERT policy isn't on the table.
-- This file creates ONLY the INSERT/UPDATE policies, nothing else, so nothing
-- can abort before they apply. Run the WHOLE file, then read the output.
-- =============================================================================

-- Make sure RLS is on (no-op if already).
alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;

-- conversations: INSERT + UPDATE
drop policy if exists "create conversations in org" on public.conversations;
create policy "create conversations in org"
  on public.conversations for insert to authenticated
  with check (org_id = public.current_org_id());

drop policy if exists "update conversations I'm in" on public.conversations;
create policy "update conversations I'm in"
  on public.conversations for update to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(id))
  with check (org_id = public.current_org_id());

-- conversation_members: INSERT + UPDATE
drop policy if exists "add members in org" on public.conversation_members;
create policy "add members in org"
  on public.conversation_members for insert to authenticated
  with check (org_id = public.current_org_id());

drop policy if exists "update my membership" on public.conversation_members;
create policy "update my membership"
  on public.conversation_members for update to authenticated
  using (org_id = public.current_org_id() and profile_id = auth.uid())
  with check (org_id = public.current_org_id() and profile_id = auth.uid());

-- messages: INSERT
drop policy if exists "send messages as myself" on public.messages;
create policy "send messages as myself"
  on public.messages for insert to authenticated
  with check (
    org_id = public.current_org_id()
    and sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

-- Show the INSERT policies now present.
do $$
declare pol record;
begin
  raise notice '';
  raise notice 'INSERT/UPDATE policies now on chat tables:';
  for pol in
    select tablename, policyname, cmd
    from pg_policies
    where schemaname='public'
      and tablename in ('conversations','conversation_members','messages')
      and cmd in ('INSERT','UPDATE')
    order by tablename, cmd
  loop
    raise notice '  %  %  (%)', rpad(pol.tablename,22), rpad(pol.policyname,34), pol.cmd;
  end loop;
  raise notice '';
end $$;
