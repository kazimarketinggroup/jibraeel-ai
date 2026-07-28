-- Decisive probe — run the WHOLE file. Likely root cause: the `authenticated`
-- role was never GRANTed table privileges on the new chat tables (Supabase's
-- default grants apply to tables that existed when they were set; brand-new
-- tables can miss them). Without INSERT privilege you get a 42501 that looks
-- exactly like an RLS denial, even though the policy is perfect.
--
-- This grants the privileges (idempotent) and returns the grant list so we can
-- see it. Run it, then I'll re-test the insert.

grant select, insert, update, delete on public.conversations        to authenticated;
grant select, insert, update, delete on public.conversation_members to authenticated;
grant select, insert, update, delete on public.messages             to authenticated;
grant select, insert                 on public.link_previews         to authenticated;

notify pgrst, 'reload schema';

-- Show what `authenticated` now has on the chat tables:
select table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee = 'authenticated'
  and table_name in ('conversations', 'conversation_members', 'messages', 'link_previews')
order by table_name, privilege_type;
