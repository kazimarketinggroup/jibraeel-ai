-- =============================================================================
-- Chat visibility fix — members only, not the whole org
-- =============================================================================
-- Bug: conversations/conversation_members were org-scoped in USING, so every
-- employee could SEE every group in the org (even ones they were never added
-- to). New members appeared to "auto-join" old groups. Proven live.
--
-- Fix: scope reads to conversations you're a MEMBER of (or that you created, so
-- a brand-new conversation is visible to its creator before/while the first
-- membership row is written). INSERT stays org-scoped via WITH CHECK, which is
-- what kept creation working. One FOR ALL policy per table, as this project
-- requires (split FOR INSERT policies aren't honored here).
-- Run the WHOLE file.
-- =============================================================================

-- conversations: read if member or creator; write within org.
drop policy if exists "conversations_rw" on public.conversations;
create policy "conversations_rw" on public.conversations
  for all to authenticated
  using (
    org_id = public.current_org_id()
    and (public.is_conversation_member(id) or created_by = auth.uid())
  )
  with check (org_id = public.current_org_id());

-- conversation_members: you can see the roster of conversations you're in;
-- you can also see rows you just inserted for a conversation you created (so
-- seeding a new chat's membership works). Insert/update stay org-scoped so an
-- admin/creator can add people.
drop policy if exists "members_rw" on public.conversation_members;
create policy "members_rw" on public.conversation_members
  for all to authenticated
  using (
    org_id = public.current_org_id()
    and (
      public.is_conversation_member(conversation_id)
      or profile_id = auth.uid()
      or exists (
        select 1 from public.conversations c
        where c.id = conversation_id and c.created_by = auth.uid()
      )
    )
  )
  with check (org_id = public.current_org_id());

-- messages policy already member-scoped — leave it. (Shown for completeness.)
drop policy if exists "messages_rw" on public.messages;
create policy "messages_rw" on public.messages
  for all to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id))
  with check (
    org_id = public.current_org_id()
    and sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

notify pgrst, 'reload schema';

select 'Chat visibility scoped to members — ping me to verify' as status;
