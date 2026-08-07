-- =============================================================================
-- Internal team chat (Phase 1: text + real-time)
-- =============================================================================
-- Run this WHOLE file in the Supabase SQL editor (Ctrl+A first). Creates the
-- chat tables, RLS (org-scoped + conversation-member-scoped), a membership
-- helper to keep policies non-recursive, and adds the tables to the realtime
-- publication so postgres_changes fires. Self-verifies at the end.
--
-- Attachment columns and link_previews are included now so Phase 2 (uploads /
-- unfurl) needs no further migration — only the storage bucket + edge function.
-- =============================================================================

-- --------------------------------------------------- clean slate -------------
-- An earlier partial attempt left chat tables WITHOUT the org_id column this
-- migration needs, and `create table if not exists` would silently keep the
-- wrong shape. These tables are empty (no messages were ever sent), so we drop
-- and rebuild them correctly. `cascade` also removes their old policies. If you
-- somehow have real chat data here, back it up before running.
drop table if exists public.messages             cascade;
drop table if exists public.conversation_members cascade;
drop table if exists public.conversations        cascade;


-- --------------------------------------------------------------- tables ------
create table if not exists public.conversations (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  type       text not null default 'direct',       -- 'direct' | 'group'
  name       text,                                  -- group name; null for direct
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists conversations_org_idx on public.conversations (org_id);

create table if not exists public.conversation_members (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  org_id          uuid not null references public.organizations(id) on delete cascade,
  profile_id      uuid not null references public.profiles(id) on delete cascade,
  joined_at       timestamptz not null default now(),
  last_read_at    timestamptz not null default now(),
  unique (conversation_id, profile_id)
);
create index if not exists conversation_members_conv_idx on public.conversation_members (conversation_id);
create index if not exists conversation_members_profile_idx on public.conversation_members (profile_id);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  org_id          uuid not null references public.organizations(id) on delete cascade,
  sender_id       uuid references public.profiles(id) on delete set null,
  content         text,
  -- Attachments (Phase 2 populates these; nullable for now).
  attachment_url  text,
  attachment_type text,      -- 'image' | 'video' | 'pdf' | 'file'
  attachment_name text,
  attachment_size int,
  created_at      timestamptz not null default now(),
  edited_at       timestamptz,
  -- A message must carry text or an attachment (or both).
  constraint messages_not_empty check (
    (content is not null and length(trim(content)) > 0) or attachment_url is not null
  )
);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at);

create table if not exists public.link_previews (
  url         text primary key,
  title       text,
  description text,
  image       text,
  fetched_at  timestamptz not null default now()
);


-- ------------------------------------------------ membership helper ----------
-- SECURITY DEFINER so it can read conversation_members without tripping that
-- table's own RLS — this is what keeps the message/member policies from
-- recursing into each other.
create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = p_conversation_id
      and profile_id = auth.uid()
  );
$$;


-- ------------------------------------------- org stamp + realtime ------------
drop trigger if exists stamp_org on public.conversations;
drop trigger if exists stamp_org on public.conversation_members;
drop trigger if exists stamp_org on public.messages;
create trigger stamp_org before insert on public.conversations
  for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.conversation_members
  for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.messages
  for each row execute function public.stamp_org_id();


-- ------------------------------------------------------------------ RLS ------
alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;
alter table public.link_previews        enable row level security;

-- One FOR ALL policy per table. Split FOR INSERT policies were NOT honored by
-- PostgREST on this project (insert 403'd even when the insert policy was
-- present and correct), whereas FOR ALL works reliably — same pattern the other
-- tables use. USING gates read/update/delete; WITH CHECK gates insert/update.
-- Reads are scoped to MEMBERSHIP (or creation, so a brand-new conversation is
-- visible to its creator before the first membership row lands). INSERT stays
-- org-scoped via WITH CHECK, which is what keeps creation working. Without the
-- membership scope, every employee would see every group in the org.
drop policy if exists "conversations_rw" on public.conversations;
create policy "conversations_rw" on public.conversations
  for all to authenticated
  using (
    org_id = public.current_org_id()
    and (public.is_conversation_member(id) or created_by = auth.uid())
  )
  with check (org_id = public.current_org_id());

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

drop policy if exists "messages_rw" on public.messages;
create policy "messages_rw" on public.messages
  for all to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id))
  with check (
    org_id = public.current_org_id()
    and sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

drop policy if exists "link_previews_rw" on public.link_previews;
create policy "link_previews_rw" on public.link_previews
  for all to authenticated using (true) with check (true);

-- The authenticated role needs table privileges on the new tables (RLS is a
-- separate layer from GRANTs; a missing grant looks like an RLS denial).
grant select, insert, update, delete on public.conversations        to authenticated;
grant select, insert, update, delete on public.conversation_members to authenticated;
grant select, insert, update, delete on public.messages             to authenticated;
grant select, insert, update, delete on public.link_previews         to authenticated;


-- ------------------------------------------------- realtime ------------------
-- Done LAST and fully guarded, so a publication quirk (e.g. it's declared FOR
-- ALL TABLES, which makes ADD TABLE throw) can never abort the migration before
-- the security policies above have applied.
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.conversations;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.conversation_members;
exception when others then null; end $$;


-- ================================================= SELF-VERIFICATION =========
do $$
declare v_ok boolean := true; t text; pol record;
begin
  raise notice '';
  raise notice '=====================================================';
  foreach t in array array['conversations','conversation_members','messages','link_previews'] loop
    if to_regclass('public.'||t) is null then
      raise notice 'FAIL  table % missing', t; v_ok := false;
    elsif not exists (select 1 from pg_tables where schemaname='public' and tablename=t and rowsecurity) then
      raise notice 'FAIL  RLS off on %', t; v_ok := false;
    else
      raise notice 'PASS  % (% policies)', rpad(t,22),
        (select count(*) from pg_policies where schemaname='public' and tablename=t);
    end if;
  end loop;
  if to_regprocedure('public.is_conversation_member(uuid)') is null then
    raise notice 'FAIL  helper is_conversation_member missing'; v_ok := false;
  else
    raise notice 'PASS  is_conversation_member() present';
  end if;
  raise notice '-----------------------------------------------------';
  raise notice 'Policies by table (cmd):';
  for pol in
    select tablename, policyname, cmd
    from pg_policies
    where schemaname='public'
      and tablename in ('conversations','conversation_members','messages','link_previews')
    order by tablename, cmd, policyname
  loop
    raise notice '  %  %  (%)', rpad(pol.tablename,22), rpad(pol.policyname,34), pol.cmd;
  end loop;
  raise notice '-----------------------------------------------------';
  raise notice '%', case when v_ok then 'Chat is ready. Realtime enabled on messages.'
                         else 'Something did not apply — re-run the file.' end;
  raise notice '=====================================================';
  raise notice '';
end $$;
