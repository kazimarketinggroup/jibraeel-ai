-- Run this and read the RESULT TABLE. Includes `permissive` — a RESTRICTIVE
-- policy anywhere here would explain an insert being denied even when the
-- permissive check passes. Copy the whole result back.
select
  tablename,
  policyname,
  cmd,
  permissive,
  roles,
  qual        as using_expr,
  with_check  as check_expr
from pg_policies
where schemaname = 'public'
  and tablename in ('conversations', 'conversation_members', 'messages', 'link_previews')
order by tablename, cmd, permissive, policyname;
