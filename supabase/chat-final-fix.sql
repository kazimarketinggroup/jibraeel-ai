-- =============================================================================
-- Chat: final fix for the conversations INSERT denial
-- =============================================================================
-- Key new evidence: integration_connections (a table created the same way,
-- around the same time) inserts fine for the same authenticated user, while
-- conversations 403s even with WITH CHECK(true) and works with RLS off. So it is
-- NOT a generic new-table cache issue — it's specific to the conversations
-- table, which we dropped/recreated several times while debugging.
--
-- The most likely leftover from those cycles is a RESTRICTIVE policy (which ANDs
-- with the permissive one and denies), or a duplicate/again-broken policy set.
-- This nukes ALL policies on the three chat tables and rebuilds a clean,
-- entirely PERMISSIVE set, then reports what remains.
-- Run the WHOLE file.
-- =============================================================================

-- 1. Drop EVERY policy on the chat tables (permissive or restrictive), by name,
--    dynamically — so nothing survives from earlier attempts.
do $$
declare p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('conversations', 'conversation_members', 'messages', 'link_previews')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- 2. Make sure RLS is enabled (it may have been left disabled by a probe).
alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;
alter table public.link_previews        enable row level security;

-- 3. Rebuild a clean, all-PERMISSIVE policy set.
create policy "conversations_select" on public.conversations
  for select to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(id));
create policy "conversations_insert" on public.conversations
  for insert to authenticated
  with check (org_id = public.current_org_id());
create policy "conversations_update" on public.conversations
  for update to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(id))
  with check (org_id = public.current_org_id());

create policy "members_select" on public.conversation_members
  for select to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id));
create policy "members_insert" on public.conversation_members
  for insert to authenticated
  with check (org_id = public.current_org_id());
create policy "members_update" on public.conversation_members
  for update to authenticated
  using (org_id = public.current_org_id() and profile_id = auth.uid())
  with check (org_id = public.current_org_id() and profile_id = auth.uid());

create policy "messages_select" on public.messages
  for select to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id));
create policy "messages_insert" on public.messages
  for insert to authenticated
  with check (
    org_id = public.current_org_id()
    and sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

create policy "link_previews_select" on public.link_previews
  for select to authenticated using (true);
create policy "link_previews_insert" on public.link_previews
  for insert to authenticated with check (true);

-- 4. Make sure the authenticated role has table privileges (idempotent).
grant select, insert, update, delete on public.conversations        to authenticated;
grant select, insert, update, delete on public.conversation_members to authenticated;
grant select, insert, update, delete on public.messages             to authenticated;
grant select, insert                 on public.link_previews         to authenticated;

notify pgrst, 'reload schema';

-- 5. Report: every policy now on conversations, with permissive flag. If any
--    row says RESTRICTIVE, that was the culprit.
select tablename, policyname, cmd, permissive, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('conversations', 'conversation_members', 'messages')
order by tablename, cmd, permissive;
