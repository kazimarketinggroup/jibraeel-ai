-- PROBE 2. WITH CHECK(true) still denied, so the cause is not that policy.
-- Two possibilities left: (a) an RLS layer we can't see, or (b) a trigger /
-- constraint firing during insert. This isolates which.
--
-- Run the WHOLE file, then tell me "done". It:
--   1. lists EVERY trigger on conversations (as a result table), and
--   2. lists every policy incl. cmd=ALL and permissive flag, and
--   3. temporarily DISABLES rls on conversations so I can test whether insert
--      works with RLS entirely out of the picture (we re-enable right after).

-- 1. triggers
select tgname, pg_get_triggerdef(oid) as def
from pg_trigger
where tgrelid = 'public.conversations'::regclass and not tgisinternal;

-- 2. ALL policies on conversations (no cmd filter, includes permissive)
select policyname, cmd, permissive, roles, qual as using_expr, with_check
from pg_policies
where schemaname='public' and tablename='conversations';

-- 3. RLS off for the test
alter table public.conversations disable row level security;
notify pgrst, 'reload schema';

select 'RLS on conversations is now DISABLED for testing — ping me' as status;
