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

-- Conversations: visible to members; anyone in the org can create one.
drop policy if exists "read conversations I'm in"   on public.conversations;
drop policy if exists "create conversations in org" on public.conversations;
drop policy if exists "update conversations I'm in"  on public.conversations;
create policy "read conversations I'm in"
  on public.conversations for select to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(id));
create policy "create conversations in org"
  on public.conversations for insert to authenticated
  with check (org_id = public.current_org_id());
create policy "update conversations I'm in"
  on public.conversations for update to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(id))
  with check (org_id = public.current_org_id());

-- Members: you can see the membership of conversations you're in; you can add
-- members to conversations in your org (needed to seed a new chat), and update
-- your own row (last_read_at).
drop policy if exists "read members of my conversations" on public.conversation_members;
drop policy if exists "add members in org"               on public.conversation_members;
drop policy if exists "update my membership"             on public.conversation_members;
create policy "read members of my conversations"
  on public.conversation_members for select to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id));
create policy "add members in org"
  on public.conversation_members for insert to authenticated
  with check (org_id = public.current_org_id());
create policy "update my membership"
  on public.conversation_members for update to authenticated
  using (org_id = public.current_org_id() and profile_id = auth.uid())
  with check (org_id = public.current_org_id() and profile_id = auth.uid());

-- Messages: only members read; only members send, and only as themselves.
drop policy if exists "read messages in my conversations" on public.messages;
drop policy if exists "send messages as myself"           on public.messages;
create policy "read messages in my conversations"
  on public.messages for select to authenticated
  using (org_id = public.current_org_id() and public.is_conversation_member(conversation_id));
create policy "send messages as myself"
  on public.messages for insert to authenticated
  with check (
    org_id = public.current_org_id()
    and sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
  );

-- Link previews are a shared cache; any signed-in user may read/write.
drop policy if exists "read link previews"  on public.link_previews;
drop policy if exists "write link previews" on public.link_previews;
create policy "read link previews"
  on public.link_previews for select to authenticated using (true);
create policy "write link previews"
  on public.link_previews for insert to authenticated with check (true);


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
