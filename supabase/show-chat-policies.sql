-- Run this and read the RESULT TABLE (not the logs). It lists every policy on
-- the chat tables, with the command and the WITH CHECK / USING expressions —
-- copy the whole result back.
select
  tablename,
  policyname,
  cmd,
  roles,
  qual        as using_expr,
  with_check  as check_expr
from pg_policies
where schemaname = 'public'
  and tablename in ('conversations', 'conversation_members', 'messages', 'link_previews')
order by tablename, cmd, policyname;
