-- =============================================================================
-- Notes, Proposals and Support Tickets
-- =============================================================================
-- Run this WHOLE file in the Supabase SQL editor (Ctrl+A first). It creates the
-- three tables behind the Notes, Proposals and Tickets pages, wires them into
-- the same multi-tenant model as everything else (org_id stamped on insert,
-- RLS scoped to the current org), and verifies itself at the end.
--
-- Access model, matching the app's route rules:
--   • notes   — everyone in the workspace can read and write their org's notes.
--   • proposals — owners/admins only (sales), like deals and clients.
--   • tickets — everyone can open a ticket and see their org's tickets;
--               only admins can change status / assignee.
-- =============================================================================


-- ---------------------------------------------------------------- enums ------
do $$ begin
  create type public.proposal_status as enum ('draft', 'sent', 'accepted', 'declined');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_status as enum ('open', 'pending', 'resolved', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;


-- ---------------------------------------------------------------- notes ------
create table if not exists public.notes (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  title      text not null,
  body       text,
  author_id  uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notes_org_idx on public.notes (org_id);


-- ------------------------------------------------------------ proposals ------
create table if not exists public.proposals (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  title       text not null,
  client_id   uuid references public.clients(id) on delete set null,
  client_name text,
  amount      numeric(12,2) not null default 0,
  status      public.proposal_status not null default 'draft',
  notes       text,
  author_id   uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists proposals_org_idx on public.proposals (org_id);


-- -------------------------------------------------------------- tickets ------
create table if not exists public.tickets (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  subject     text not null,
  body        text,
  status      public.ticket_status not null default 'open',
  priority    public.ticket_priority not null default 'medium',
  opened_by   uuid references public.profiles(id) on delete set null,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists tickets_org_idx on public.tickets (org_id);


-- --------------------------------------------------- org stamp + updated_at --
drop trigger if exists stamp_org on public.notes;
drop trigger if exists stamp_org on public.proposals;
drop trigger if exists stamp_org on public.tickets;
create trigger stamp_org before insert on public.notes
  for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.proposals
  for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.tickets
  for each row execute function public.stamp_org_id();

drop trigger if exists set_updated_at on public.notes;
drop trigger if exists set_updated_at on public.proposals;
drop trigger if exists set_updated_at on public.tickets;
create trigger set_updated_at before update on public.notes
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.proposals
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tickets
  for each row execute function public.set_updated_at();


-- ------------------------------------------------------------------ RLS ------
alter table public.notes     enable row level security;
alter table public.proposals enable row level security;
alter table public.tickets   enable row level security;

-- Notes: everyone in the org reads and writes.
drop policy if exists "org members manage notes" on public.notes;
create policy "org members manage notes"
  on public.notes for all to authenticated
  using (org_id = public.current_org_id())
  with check (org_id = public.current_org_id());

-- Proposals: sales — owners/admins only.
drop policy if exists "org admins manage proposals" on public.proposals;
create policy "org admins manage proposals"
  on public.proposals for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- Tickets: everyone can read + open; admins can also update/delete.
drop policy if exists "org members read tickets"  on public.tickets;
drop policy if exists "org members open tickets"   on public.tickets;
drop policy if exists "org admins manage tickets"  on public.tickets;

create policy "org members read tickets"
  on public.tickets for select to authenticated
  using (org_id = public.current_org_id());

create policy "org members open tickets"
  on public.tickets for insert to authenticated
  with check (org_id = public.current_org_id());

create policy "org admins manage tickets"
  on public.tickets for update to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

drop policy if exists "org admins delete tickets" on public.tickets;
create policy "org admins delete tickets"
  on public.tickets for delete to authenticated
  using (org_id = public.current_org_id() and public.is_admin());


-- ================================================= SELF-VERIFICATION =========
do $$
declare
  v_ok boolean := true;
  t    text;
begin
  raise notice '';
  raise notice '=====================================================';
  foreach t in array array['notes','proposals','tickets'] loop
    if to_regclass('public.' || t) is null then
      raise notice 'FAIL  table % missing', t;
      v_ok := false;
    elsif not exists (
      select 1 from pg_tables where schemaname='public' and tablename=t and rowsecurity
    ) then
      raise notice 'FAIL  RLS not enabled on %', t;
      v_ok := false;
    else
      raise notice 'PASS  % exists with RLS on (% policies)',
        rpad(t,10),
        (select count(*) from pg_policies where schemaname='public' and tablename=t);
    end if;
  end loop;
  raise notice '-----------------------------------------------------';
  if v_ok then
    raise notice 'Notes, Proposals and Tickets are ready.';
  else
    raise notice 'Something did not apply — re-run the whole file.';
  end if;
  raise notice '=====================================================';
  raise notice '';
end $$;
