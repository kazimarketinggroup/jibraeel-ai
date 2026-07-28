-- Run the WHOLE file. It (1) forces PostgREST to reload its schema cache — the
-- usual reason a brand-new table's RLS policies aren't honoured yet — and
-- (2) returns the policy list WITH the `permissive` flag, so a RESTRICTIVE
-- policy (which would deny even when the permissive check passes) is visible.

notify pgrst, 'reload schema';

select
  tablename,
  policyname,
  cmd,
  permissive,          -- must be PERMISSIVE; a RESTRICTIVE row here denies
  roles,
  with_check as check_expr
from pg_policies
where schemaname = 'public'
  and tablename in ('conversations', 'conversation_members', 'messages')
order by tablename, cmd, permissive;
