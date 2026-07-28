-- =============================================================================
-- Chat: re-enable RLS, restore the real policy, force a genuine reload
-- =============================================================================
-- Diagnosis is complete: with RLS OFF the insert works (201); with RLS ON even
-- WITH CHECK(true) is denied. That pattern means PostgREST was serving a STALE
-- policy cache for the brand-new table — the earlier `notify pgrst` didn't take.
-- This restores the correct security and forces the reload for real.
-- Run the WHOLE file.
-- =============================================================================

-- 1. Restore the correct INSERT policy (replace the temporary WITH CHECK(true)).
drop policy if exists "create conversations in org" on public.conversations;
create policy "create conversations in org"
  on public.conversations for insert to authenticated
  with check (org_id = public.current_org_id());

-- 2. Re-enable RLS on conversations.
alter table public.conversations enable row level security;

-- 3. Force PostgREST to rebuild its schema cache. A DDL COMMENT bumps the
--    catalog in a way PostgREST reliably picks up, and we also send the
--    NOTIFY. Between the two the API will re-read the current policies.
comment on table public.conversations is 'Chat conversations (direct/group). RLS: members only.';
comment on table public.conversation_members is 'Membership of chat conversations.';
comment on table public.messages is 'Chat messages. RLS: conversation members only.';
notify pgrst, 'reload schema';

select 'RLS restored + reload signalled — ping me to verify' as status;
