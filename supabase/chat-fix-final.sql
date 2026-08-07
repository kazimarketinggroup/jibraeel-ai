-- =============================================================================
-- Chat: THE fix — use FOR ALL policies (split FOR INSERT wasn't honored)
-- =============================================================================
-- Proven: with a single FOR ALL policy the conversations insert works (201);
-- with split FOR SELECT / FOR INSERT / FOR UPDATE it 403'd every time, even
-- though the INSERT policy was present, permissive and correct. So we express
-- each table's rule as one FOR ALL policy (USING governs read/update/delete,
-- WITH CHECK governs insert/update), exactly like the tables that always worked.
-- Run the WHOLE file.
-- =============================================================================

-- Drop every existing policy on the chat tables.
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname='public'
      and tablename in ('conversations','conversation_members','messages','link_previews')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;
alter table public.link_previews        enable row level security;

-- Make sure org_id gets stamped on insert (the app inserts without it). If this
-- trigger is missing, org_id stays null and the insert fails NOT NULL / the RLS
-- check. Recreate it to be certain.
drop trigger if exists stamp_org on public.conversations;
drop trigger if exists stamp_org on public.conversation_members;
drop trigger if exists stamp_org on public.messages;
create trigger stamp_org before insert on public.conversations
  for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.conversation_members
  for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.messages
  for each row execute function public.stamp_org_id();

-- Conversations: members read/update; anyone in the org can insert (seed a chat).
-- USING gates read/update/delete; WITH CHECK gates insert/update. Insert can't
-- require membership (the membership row is created right after), so the insert
-- side is org-scoped and the read side is member-scoped.
create policy "conversations_rw" on public.conversations
  for all to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(id))
  with check (org_id = public.current_org_id());

-- Members: read the membership of conversations you're in; insert/update within
-- your org (adding people to a new chat, and updating your own last_read_at).
create policy "members_rw" on public.conversation_members
  for all to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id))
  with check (org_id = public.current_org_id());

-- Messages: members read; members send as themselves.
create policy "messages_rw" on public.messages
  for all to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id))
  with check (
    org_id = public.current_org_id()
    and sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

-- Link previews: shared cache, any signed-in user.
create policy "link_previews_rw" on public.link_previews
  for all to authenticated
  using (true) with check (true);

grant select, insert, update, delete on public.conversations        to authenticated;
grant select, insert, update, delete on public.conversation_members to authenticated;
grant select, insert, update, delete on public.messages             to authenticated;
grant select, insert, update, delete on public.link_previews         to authenticated;

notify pgrst, 'reload schema';

select 'Chat policies rebuilt as FOR ALL — ping me to verify end to end' as status;
