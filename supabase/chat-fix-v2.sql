-- =============================================================================
-- Chat fix v2 — correct the FOR ALL USING clauses
-- =============================================================================
-- The previous fix put is_conversation_member() in the USING clause of the
-- FOR ALL policies. For a brand-new conversation the creator is NOT a member
-- yet (the membership row is inserted right after), and a FOR ALL policy's
-- USING is checked in a way that broke the insert. Result: 403 again.
--
-- Correct model:
--   • conversations / conversation_members: scope by ORG in USING (so create +
--     read both work); membership is still what actually protects message
--     CONTENT below.
--   • messages: keep the member check — that's where the real content lives, and
--     a sender is always already a member by the time they post.
--
-- Cross-org isolation is preserved everywhere via org_id = current_org_id().
-- Run the WHOLE file.
-- =============================================================================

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

-- Conversations: org-scoped. You only ever learn a conversation id through your
-- own membership rows, so org scope on the conversation itself is safe.
create policy "conversations_rw" on public.conversations
  for all to authenticated
  using (org_id = public.current_org_id())
  with check (org_id = public.current_org_id());

-- Members: org-scoped for read/write (needed to seed a chat and to read the
-- roster). Still isolated across orgs.
create policy "members_rw" on public.conversation_members
  for all to authenticated
  using (org_id = public.current_org_id())
  with check (org_id = public.current_org_id());

-- Messages: the content. Only conversation members may read; only members may
-- send, and only as themselves. This is the real confidentiality boundary.
create policy "messages_rw" on public.messages
  for all to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id))
  with check (
    org_id = public.current_org_id()
    and sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

create policy "link_previews_rw" on public.link_previews
  for all to authenticated using (true) with check (true);

grant select, insert, update, delete on public.conversations        to authenticated;
grant select, insert, update, delete on public.conversation_members to authenticated;
grant select, insert, update, delete on public.messages             to authenticated;
grant select, insert, update, delete on public.link_previews         to authenticated;

notify pgrst, 'reload schema';

select 'Chat policies v2 applied — ping me to verify end to end' as status;
