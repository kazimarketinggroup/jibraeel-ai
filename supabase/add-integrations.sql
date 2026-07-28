-- =============================================================================
-- Integration connections
-- =============================================================================
-- Run this WHOLE file in the Supabase SQL editor (Ctrl+A first). It stores which
-- integrations each workspace has connected. The catalogue of *available*
-- integrations lives in the app; this table only records connection STATE per
-- org (connected / disconnected, when, by whom).
--
-- The real OAuth handshake for each provider is added later, per provider, once
-- its API keys exist. This table is what that handshake will write to — and it
-- already powers the connect/disconnect management UI today.
--
-- Access: owners/admins only — connecting a workspace to an outside service is
-- an admin action, same as billing.
-- =============================================================================

create table if not exists public.integration_connections (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations(id) on delete cascade,
  -- Stable key from the app catalogue, e.g. 'slack', 'google-calendar'.
  provider     text not null,
  connected    boolean not null default true,
  -- Free-form provider metadata (account name, scopes) once OAuth is wired.
  metadata     jsonb not null default '{}'::jsonb,
  connected_by uuid references public.profiles(id) on delete set null,
  connected_at timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- One connection row per provider per org.
  unique (org_id, provider)
);
create index if not exists integration_connections_org_idx
  on public.integration_connections (org_id);

drop trigger if exists stamp_org on public.integration_connections;
create trigger stamp_org before insert on public.integration_connections
  for each row execute function public.stamp_org_id();

drop trigger if exists set_updated_at on public.integration_connections;
create trigger set_updated_at before update on public.integration_connections
  for each row execute function public.set_updated_at();

alter table public.integration_connections enable row level security;

drop policy if exists "org admins manage integrations" on public.integration_connections;
create policy "org admins manage integrations"
  on public.integration_connections for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());


-- ================================================= SELF-VERIFICATION =========
do $$
declare v_ok boolean := true;
begin
  raise notice '';
  raise notice '=====================================================';
  if to_regclass('public.integration_connections') is null then
    raise notice 'FAIL  table integration_connections missing';
    v_ok := false;
  elsif not exists (
    select 1 from pg_tables
    where schemaname='public' and tablename='integration_connections' and rowsecurity
  ) then
    raise notice 'FAIL  RLS not enabled on integration_connections';
    v_ok := false;
  else
    raise notice 'PASS  integration_connections ready (% policies)',
      (select count(*) from pg_policies
        where schemaname='public' and tablename='integration_connections');
  end if;
  raise notice '-----------------------------------------------------';
  raise notice '%', case when v_ok then 'Integrations storage is ready.'
                         else 'Something did not apply — re-run the file.' end;
  raise notice '=====================================================';
  raise notice '';
end $$;
