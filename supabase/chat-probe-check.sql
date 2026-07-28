-- DECISIVE PROBE. Temporarily make the conversations INSERT check always-true.
-- Run the whole file, then tell me "done". I'll immediately test an insert:
--   • if it now SUCCEEDS  -> the org_id = current_org_id() expression is
--     evaluating false/null in this table's context (the real bug), and I'll
--     fix that specifically.
--   • if it STILL FAILS   -> the cause is outside this policy entirely
--     (another policy, a trigger, a constraint) and I'll chase that.
--
-- This is temporary; we restore the correct policy immediately after.

drop policy if exists "create conversations in org" on public.conversations;
create policy "create conversations in org"
  on public.conversations for insert to authenticated
  with check (true);

notify pgrst, 'reload schema';

select 'conversations insert check is now TRUE — ping me to test' as status;
