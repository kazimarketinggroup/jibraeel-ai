-- Decisive: the only structural difference left between conversations (fails)
-- and notes (works) is that notes uses a single FOR ALL policy while
-- conversations uses split FOR SELECT / FOR INSERT / FOR UPDATE policies.
-- Rebuild conversations with a single FOR ALL policy exactly like notes, and
-- see if insert then works. Run the WHOLE file, then tell me "done".

drop policy if exists "conversations_select" on public.conversations;
drop policy if exists "conversations_insert" on public.conversations;
drop policy if exists "conversations_update" on public.conversations;
drop policy if exists "conversations_all"    on public.conversations;

-- Single FOR ALL policy, mirroring the notes pattern (using + with check on
-- org membership). SELECT still needs the member check, but to isolate the
-- INSERT question we first test the simplest org-only rule like notes uses.
create policy "conversations_all" on public.conversations
  for all to authenticated
  using (org_id = public.current_org_id())
  with check (org_id = public.current_org_id());

notify pgrst, 'reload schema';

select 'conversations now uses one FOR ALL policy (org-only) — ping me' as status;
