-- Absolute minimum: create ONLY the conversations INSERT policy, then show it.
-- Run this whole thing. The SELECT at the end returns a table you can read.

drop policy if exists "create conversations in org" on public.conversations;

create policy "create conversations in org"
  on public.conversations
  for insert
  to authenticated
  with check (org_id = public.current_org_id());

select tablename, policyname, cmd, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'conversations'
order by cmd;
