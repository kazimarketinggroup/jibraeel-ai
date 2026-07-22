-- =============================================================================
-- DealFlow by KMG — multi-tenant SaaS schema for Supabase
-- =============================================================================
-- HOW TO USE
--   1. Supabase project → SQL Editor → New query
--   2. Paste this whole file → Run
--   3. Then run section 10 (bootstrap) once to make yourself super admin.
--
-- Re-running is safe: everything in `public` that belongs to DealFlow is
-- dropped and recreated. Rows in `auth.users` are never touched.
--
-- =============================================================================
-- THE THREE ROLES
-- =============================================================================
--   super_admin  KMG staff. Runs the platform. Sees every organization's
--                metadata, plan and subscription — but NOT their business
--                data (deals, invoices, tasks stay private to each tenant).
--                Lives in `platform_admins`, separate from `profiles`.
--
--   owner        Buys the product and owns one organization. Full control of
--                everything inside that organization, including inviting
--                staff and managing their own billing.
--
--   admin        Optional second-in-command inside an organization. Same
--                powers as owner except billing and deleting the org.
--
--   employee     Staff added by an owner. Scoped to their own work.
--
-- TENANCY MODEL
--   One user belongs to exactly one organization (`profiles.org_id`).
--   Every business table carries `org_id`, and RLS makes cross-tenant reads
--   impossible — an organization can only ever see its own rows.
-- =============================================================================


-- =============================================================================
-- 0. EXTENSIONS
-- =============================================================================
create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";


-- =============================================================================
-- 1. CLEAN SLATE (safe re-run)
-- =============================================================================
drop table if exists public.comment_attachments cascade;
drop table if exists public.comments            cascade;
drop table if exists public.event_attendees     cascade;
drop table if exists public.calendar_events     cascade;
drop table if exists public.notifications       cascade;
drop table if exists public.activities          cascade;
drop table if exists public.invoice_line_items  cascade;
drop table if exists public.invoices            cascade;
drop table if exists public.task_assignees      cascade;
drop table if exists public.tasks               cascade;
drop table if exists public.task_statuses       cascade;
drop table if exists public.project_members     cascade;
drop table if exists public.projects            cascade;
drop table if exists public.deals               cascade;
drop table if exists public.clients             cascade;
drop table if exists public.invites             cascade;
drop table if exists public.billing_history     cascade;
drop table if exists public.subscriptions       cascade;
drop table if exists public.profiles            cascade;
drop table if exists public.organizations       cascade;
drop table if exists public.plans               cascade;
drop table if exists public.platform_admins     cascade;
drop table if exists public.platform_audit_log  cascade;

drop view if exists public.invoice_totals       cascade;
drop view if exists public.admin_organizations  cascade;
drop view if exists public.admin_platform_stats cascade;

drop type if exists public.org_role          cascade;
drop type if exists public.member_status     cascade;
drop type if exists public.client_status     cascade;
drop type if exists public.deal_stage        cascade;
drop type if exists public.task_priority     cascade;
drop type if exists public.project_status    cascade;
drop type if exists public.project_role      cascade;
drop type if exists public.invoice_status    cascade;
drop type if exists public.notification_type cascade;
drop type if exists public.activity_type     cascade;
drop type if exists public.event_type        cascade;
drop type if exists public.attachment_kind   cascade;
drop type if exists public.subscription_status cascade;
drop type if exists public.org_status        cascade;
drop type if exists public.billing_interval  cascade;


-- =============================================================================
-- 2. ENUMS
-- =============================================================================
-- 'owner' is the person who bought the product; 'admin' is their deputy.
create type public.org_role          as enum ('owner', 'admin', 'employee');
create type public.member_status     as enum ('active', 'suspended', 'pending');
create type public.org_status        as enum ('active', 'suspended', 'cancelled');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'cancelled', 'expired');
create type public.billing_interval  as enum ('monthly', 'yearly');

create type public.client_status     as enum ('active', 'prospect', 'archived');
create type public.deal_stage        as enum ('lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost');
create type public.task_priority     as enum ('low', 'medium', 'high', 'urgent');
create type public.project_status    as enum ('planning', 'active', 'on_hold', 'completed');
create type public.project_role      as enum ('lead', 'reviewer', 'contributor');
create type public.invoice_status    as enum ('draft', 'pending', 'paid', 'overdue');
create type public.notification_type as enum ('deal', 'task', 'invoice', 'project', 'team', 'system');
create type public.activity_type     as enum ('deal_created','deal_moved','deal_won','task_created','task_completed','invoice_sent','invoice_paid','member_joined','comment_added');
create type public.event_type        as enum ('meeting', 'task_due', 'invoice_due', 'custom');
create type public.attachment_kind   as enum ('file', 'link');


-- =============================================================================
-- 3. PLATFORM LAYER (KMG's own tables)
-- =============================================================================

-- ---------------------------------------------------------- platform_admins --
-- KMG staff who run the SaaS. Deliberately separate from `profiles` so a
-- super admin is not a member of any customer organization.
create table public.platform_admins (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  name       text not null default '',
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- Every sensitive platform action is written here.
create table public.platform_audit_log (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid references public.platform_admins(id) on delete set null,
  admin_email text,
  action      text not null,
  target_org  uuid,
  detail      jsonb,
  created_at  timestamptz not null default now()
);
create index platform_audit_created_idx on public.platform_audit_log (created_at desc);

-- ------------------------------------------------------------------- plans --
-- The products owners buy. Managed by super admins.
create table public.plans (
  id             text primary key,             -- 'starter' | 'pro' | 'business'
  name           text not null,
  description    text,
  price_monthly  numeric(10,2) not null default 0,
  price_yearly   numeric(10,2) not null default 0,
  seat_limit     int,                          -- null = unlimited
  features       jsonb not null default '[]'::jsonb,
  is_active      boolean not null default true,
  sort_order     int not null default 0,
  stripe_price_id_monthly text,
  stripe_price_id_yearly  text,
  created_at     timestamptz not null default now()
);

insert into public.plans (id, name, description, price_monthly, price_yearly, seat_limit, sort_order, features) values
  ('starter',  'Starter',  'For individuals getting organized.', 0,  0,  3,    10,
   '["1 workspace","Up to 3 seats","Pipeline & tasks","Basic invoicing"]'::jsonb),
  ('pro',      'Pro',      'For growing sales teams.',           29, 24, 25,   20,
   '["Everything in Starter","Unlimited deals & tasks","Branded invoicing","Projects & comments","Role-based access"]'::jsonb),
  ('business', 'Business', 'For scaling organizations.',         59, 49, null, 30,
   '["Everything in Pro","Unlimited seats","Advanced analytics","SSO & audit logs","API access"]'::jsonb);

-- ----------------------------------------------------------- organizations --
-- One row per customer company. This is the tenant boundary.
create table public.organizations (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text unique,
  logo_url     text,
  industry     text,
  size         text,
  address      text,
  default_tax_rate numeric(5,2) not null default 8,
  status       public.org_status not null default 'active',
  onboarded    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index organizations_status_idx on public.organizations (status);
create index organizations_name_trgm_idx on public.organizations using gin (name gin_trgm_ops);

-- ----------------------------------------------------------- subscriptions --
-- What each organization is paying for. One active row per organization.
create table public.subscriptions (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null unique references public.organizations(id) on delete cascade,
  plan_id           text not null references public.plans(id),
  status            public.subscription_status not null default 'trialing',
  billing_interval  public.billing_interval not null default 'monthly',
  seats             int not null default 1,          -- seats purchased
  trial_ends_at     timestamptz default (now() + interval '14 days'),
  current_period_start timestamptz not null default now(),
  current_period_end   timestamptz not null default (now() + interval '1 month'),
  cancel_at_period_end boolean not null default false,
  cancelled_at      timestamptz,
  -- Filled in when Stripe is wired up.
  stripe_customer_id     text,
  stripe_subscription_id text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index subscriptions_status_idx on public.subscriptions (status);
create index subscriptions_plan_idx   on public.subscriptions (plan_id);

-- --------------------------------------------------------- billing_history --
-- What organizations have paid KMG. Feeds platform revenue reporting.
create table public.billing_history (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations(id) on delete cascade,
  amount       numeric(12,2) not null,
  currency     text not null default 'GBP',
  status       text not null default 'paid',       -- paid | refunded | failed
  description  text,
  period_start timestamptz,
  period_end   timestamptz,
  stripe_invoice_id text,
  paid_at      timestamptz default now(),
  created_at   timestamptz not null default now()
);
create index billing_history_org_idx  on public.billing_history (org_id, paid_at desc);


-- =============================================================================
-- 4. TENANT TABLES
-- =============================================================================

-- ---------------------------------------------------------------- profiles --
-- One row per signed-in user, tied to exactly one organization.
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  org_id      uuid references public.organizations(id) on delete cascade,
  name        text not null default '',
  email       text not null,
  avatar_url  text,
  title       text,
  org_role    public.org_role      not null default 'employee',
  status      public.member_status not null default 'active',
  joined_at   timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index profiles_org_idx      on public.profiles (org_id);
create index profiles_org_role_idx on public.profiles (org_id, org_role);
create index profiles_name_trgm_idx on public.profiles using gin (name gin_trgm_ops);

-- Exactly one owner per organization.
create unique index profiles_one_owner_per_org
  on public.profiles (org_id) where org_role = 'owner';

-- ----------------------------------------------------------------- invites --
create table public.invites (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  email       text not null,
  org_role    public.org_role not null default 'employee',
  token       text not null unique default encode(gen_random_bytes(16), 'hex'),
  invited_by  uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  expires_at  timestamptz not null default (now() + interval '14 days'),
  created_at  timestamptz not null default now()
);
create index invites_email_idx on public.invites (lower(email));
create index invites_org_idx   on public.invites (org_id);

-- ----------------------------------------------------------------- clients --
create table public.clients (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations(id) on delete cascade,
  name         text not null,
  company_name text not null,
  email        text not null,
  phone        text,
  website      text,
  address      text,
  status       public.client_status not null default 'active',
  notes        text,
  owner_id     uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index clients_org_idx    on public.clients (org_id);
create index clients_status_idx on public.clients (org_id, status);
create unique index clients_email_uniq on public.clients (org_id, lower(email));

-- ------------------------------------------------------------------- deals --
create table public.deals (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations(id) on delete cascade,
  title            text not null,
  company          text not null,
  client_id        uuid references public.clients(id) on delete set null,
  value            numeric(14,2) not null default 0,
  stage            public.deal_stage not null default 'lead',
  owner_id         uuid references public.profiles(id) on delete set null,
  contact_name     text,
  contact_email    text,
  notes            text,
  probability      int check (probability between 0 and 100),
  stage_entered_at timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index deals_org_idx   on public.deals (org_id);
create index deals_stage_idx on public.deals (org_id, stage);
create index deals_owner_idx on public.deals (owner_id);

-- ---------------------------------------------------------------- projects --
create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  name        text not null,
  description text,
  status      public.project_status not null default 'planning',
  progress    int not null default 0 check (progress between 0 and 100),
  due_date    timestamptz,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index projects_org_idx on public.projects (org_id, status);

create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  org_id     uuid not null references public.organizations(id) on delete cascade,
  role       public.project_role not null default 'contributor',
  added_at   timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index project_members_user_idx on public.project_members (user_id);
create index project_members_org_idx  on public.project_members (org_id);

-- ----------------------------------------------------------- task_statuses --
-- Built-ins are shared (org_id null); custom statuses belong to one org.
create table public.task_statuses (
  id         text primary key,
  org_id     uuid references public.organizations(id) on delete cascade,
  label      text not null,
  color      text not null default 'gray',
  is_done    boolean not null default false,
  built_in   boolean not null default false,
  sort_order int not null default 100,
  created_at timestamptz not null default now()
);
create index task_statuses_org_idx on public.task_statuses (org_id);

insert into public.task_statuses (id, org_id, label, color, is_done, built_in, sort_order) values
  ('todo',        null, 'Not started',        'gray',  false, true, 10),
  ('in_progress', null, 'In progress',        'blue',  false, true, 20),
  ('review',      null, 'Waiting for review', 'amber', false, true, 30),
  ('done',        null, 'Complete',           'green', true,  true, 40);

-- ------------------------------------------------------------------- tasks --
create table public.tasks (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations(id) on delete cascade,
  title          text not null,
  description    text,
  status         text not null default 'todo' references public.task_statuses(id) on update cascade,
  priority       public.task_priority not null default 'medium',
  assigned_by_id uuid references public.profiles(id) on delete set null,
  due_date       timestamptz,
  project_id     uuid references public.projects(id) on delete cascade,
  deal_id        uuid references public.deals(id)    on delete set null,
  client_id      uuid references public.clients(id)  on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index tasks_org_idx      on public.tasks (org_id, status);
create index tasks_project_idx  on public.tasks (project_id);
create index tasks_due_date_idx on public.tasks (org_id, due_date);

create table public.task_assignees (
  task_id uuid not null references public.tasks(id)    on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  org_id  uuid not null references public.organizations(id) on delete cascade,
  primary key (task_id, user_id)
);
create index task_assignees_user_idx on public.task_assignees (user_id);

-- ---------------------------------------------------------------- invoices --
create table public.invoices (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations(id) on delete cascade,
  number         text not null,
  client_id      uuid references public.clients(id) on delete set null,
  client_name    text not null,
  client_email   text,
  client_address text,
  status         public.invoice_status not null default 'draft',
  issued_at      timestamptz not null default now(),
  due_at         timestamptz not null,
  sent_at        timestamptz,
  tax_rate       numeric(5,2) not null default 0,
  notes          text,
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- Invoice numbers are unique per organization, not globally.
  unique (org_id, number)
);
create index invoices_org_idx    on public.invoices (org_id, status);
create index invoices_due_at_idx on public.invoices (org_id, due_at);

create table public.invoice_line_items (
  id          uuid primary key default gen_random_uuid(),
  invoice_id  uuid not null references public.invoices(id) on delete cascade,
  org_id      uuid not null references public.organizations(id) on delete cascade,
  description text not null default '',
  quantity    numeric(12,2) not null default 1,
  unit_price  numeric(14,2) not null default 0,
  sort_order  int not null default 0
);
create index invoice_line_items_invoice_idx on public.invoice_line_items (invoice_id);

create or replace view public.invoice_totals as
select
  i.id     as invoice_id,
  i.org_id as org_id,
  coalesce(sum(li.quantity * li.unit_price), 0) as subtotal,
  round(coalesce(sum(li.quantity * li.unit_price), 0) * i.tax_rate / 100, 2) as tax,
  round(coalesce(sum(li.quantity * li.unit_price), 0) * (1 + i.tax_rate / 100), 2) as total
from public.invoices i
left join public.invoice_line_items li on li.invoice_id = i.id
group by i.id, i.org_id, i.tax_rate;

-- --------------------------------------------------------- calendar_events --
create table public.calendar_events (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.organizations(id) on delete cascade,
  title             text not null,
  type              public.event_type not null default 'meeting',
  start_time        timestamptz not null,
  end_time          timestamptz,
  all_day           boolean not null default false,
  description       text,
  location          text,
  linked_task_id    uuid references public.tasks(id)    on delete cascade,
  linked_invoice_id uuid references public.invoices(id) on delete cascade,
  linked_deal_id    uuid references public.deals(id)    on delete set null,
  created_by        uuid references public.profiles(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint calendar_events_time_order check (end_time is null or end_time > start_time)
);
create index calendar_events_org_idx on public.calendar_events (org_id, start_time);
create unique index calendar_events_task_uniq
  on public.calendar_events (linked_task_id) where linked_task_id is not null;
create unique index calendar_events_invoice_uniq
  on public.calendar_events (linked_invoice_id) where linked_invoice_id is not null;

create table public.event_attendees (
  event_id uuid not null references public.calendar_events(id) on delete cascade,
  user_id  uuid not null references public.profiles(id)        on delete cascade,
  org_id   uuid not null references public.organizations(id)   on delete cascade,
  primary key (event_id, user_id)
);
create index event_attendees_user_idx on public.event_attendees (user_id);

-- ---------------------------------------------------------------- comments --
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  body       text not null default '',
  author_id  uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  task_id    uuid references public.tasks(id)    on delete cascade,
  deal_id    uuid references public.deals(id)    on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint comments_one_parent check (
    (project_id is not null)::int + (task_id is not null)::int + (deal_id is not null)::int = 1
  )
);
create index comments_org_idx     on public.comments (org_id);
create index comments_project_idx on public.comments (project_id);
create index comments_task_idx    on public.comments (task_id);

create table public.comment_attachments (
  id         uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  org_id     uuid not null references public.organizations(id) on delete cascade,
  kind       public.attachment_kind not null default 'file',
  name       text not null,
  url        text not null,
  size_bytes bigint,
  mime_type  text,
  created_at timestamptz not null default now()
);
create index comment_attachments_comment_idx on public.comment_attachments (comment_id);

-- ------------------------------------------------ activities & notifications --
create table public.activities (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  type       public.activity_type not null,
  actor_id   uuid references public.profiles(id) on delete set null,
  actor_name text not null default '',
  message    text not null,
  created_at timestamptz not null default now()
);
create index activities_org_idx on public.activities (org_id, created_at desc);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  type       public.notification_type not null default 'system',
  title      text not null,
  body       text not null default '',
  actor_name text,
  read       boolean not null default false,
  link       text,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, read, created_at desc);


-- =============================================================================
-- 5. HELPER FUNCTIONS
-- =============================================================================
-- All SECURITY DEFINER so policies can read `profiles` without recursing
-- into the policies defined on `profiles` itself.
-- =============================================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Which organization does the caller belong to?
create or replace function public.current_org_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select org_id from public.profiles where id = auth.uid();
$$;

-- Owner or admin inside their own organization.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and org_role in ('owner', 'admin')
      and status = 'active'
  );
$$;

-- The person who bought the product. Billing and org deletion are theirs alone.
create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and org_role = 'owner' and status = 'active'
  );
$$;

-- KMG staff running the platform.
create or replace function public.is_super_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.platform_admins
    where id = auth.uid() and is_active
  );
$$;

create or replace function public.is_task_assignee(p_task_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.task_assignees
    where task_id = p_task_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_project_id and user_id = auth.uid()
  );
$$;

-- Seats in use = active members + invites still outstanding. Counting the
-- pending invites stops an org inviting past its plan before people accept.
create or replace function public.org_seats_used(p_org_id uuid)
returns int
language sql stable security definer set search_path = public
as $$
  select (
    (select count(*) from public.profiles
      where org_id = p_org_id and status <> 'suspended')
  + (select count(*) from public.invites
      where org_id = p_org_id and accepted_at is null and expires_at > now())
  )::int;
$$;

create or replace function public.org_can_add_seat(p_org_id uuid)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare
  v_limit int;
  v_seats int;
  v_used  int;
begin
  select p.seat_limit, s.seats
    into v_limit, v_seats
  from public.subscriptions s
  join public.plans p on p.id = s.plan_id
  where s.org_id = p_org_id;

  -- No subscription row yet (fresh org) — allow.
  if not found then return true; end if;

  -- Unlimited plan.
  if v_limit is null then return true; end if;

  -- The plan's seat_limit is the hard ceiling; `seats` (what they actually
  -- bought) can be lower, never higher.
  v_used := public.org_seats_used(p_org_id);
  return v_used < least(coalesce(v_seats, v_limit), v_limit);
end;
$$;


-- =============================================================================
-- 6. TRIGGERS
-- =============================================================================

create trigger set_updated_at before update on public.organizations   for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.subscriptions   for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.profiles        for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.clients         for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.deals           for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.projects        for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tasks           for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.invoices        for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.calendar_events for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.comments        for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Signup routing.
--   • invite token in metadata  → join that organization with the invited role
--   • no invite                 → create a new organization, caller is owner
--   • flagged as platform staff → create a platform_admins row instead
--
-- Pass metadata at signup, e.g.:
--   supabase.auth.signUp({ email, password, options: { data: {
--     full_name: 'Alex Morgan', invite_token: 'abc123', company_name: 'Acme'
--   }}})
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_invite   public.invites%rowtype;
  v_org_id   uuid;
  v_name     text;
  v_company  text;
  v_token    text;
begin
  v_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    split_part(new.email, '@', 1)
  );
  v_token   := nullif(new.raw_user_meta_data->>'invite_token', '');
  v_company := nullif(new.raw_user_meta_data->>'company_name', '');

  -- (a) KMG platform staff — no organization at all.
  if coalesce(new.raw_user_meta_data->>'platform_admin', 'false') = 'true' then
    insert into public.platform_admins (id, email, name)
    values (new.id, new.email, v_name);
    return new;
  end if;

  -- (b) Joining an existing organization by invite.
  if v_token is not null then
    select * into v_invite
    from public.invites
    where token = v_token and accepted_at is null and expires_at > now()
    limit 1;
  end if;

  -- No usable token? Fall back to a pending invite matching their email.
  -- (Checking v_invite.id rather than FOUND, since the lookup above is
  --  conditional and FOUND would otherwise carry a stale value.)
  if v_invite.id is null then
    select * into v_invite
    from public.invites
    where lower(email) = lower(new.email)
      and accepted_at is null
      and expires_at > now()
    order by created_at desc
    limit 1;
  end if;

  if v_invite.id is not null then
    insert into public.profiles (id, org_id, email, name, avatar_url, org_role)
    values (
      new.id, v_invite.org_id, new.email, v_name,
      coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
      v_invite.org_role
    );

    update public.invites set accepted_at = now() where id = v_invite.id;

    insert into public.activities (org_id, type, actor_id, actor_name, message)
    values (v_invite.org_id, 'member_joined', new.id, v_name, 'joined the workspace');

    return new;
  end if;

  -- (c) Nobody invited them — this is a new customer. Create their org and
  --     start a 14-day trial on the Starter plan.
  insert into public.organizations (name)
  values (coalesce(v_company, v_name || '''s workspace'))
  returning id into v_org_id;

  insert into public.subscriptions (org_id, plan_id, status)
  values (v_org_id, 'starter', 'trialing');

  insert into public.profiles (id, org_id, email, name, avatar_url, org_role)
  values (
    new.id, v_org_id, new.email, v_name,
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
    'owner'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Stamp org_id automatically so the client never has to send it, and can
-- never forge it.
-- ---------------------------------------------------------------------------
create or replace function public.stamp_org_id()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.org_id is null then
    new.org_id := public.current_org_id();
  end if;
  return new;
end;
$$;

create trigger stamp_org before insert on public.clients         for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.deals           for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.projects        for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.tasks           for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.invoices        for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.calendar_events for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.comments        for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.activities      for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.notifications   for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.invites         for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.project_members for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.task_assignees  for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.event_attendees for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.invoice_line_items for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.comment_attachments for each row execute function public.stamp_org_id();
create trigger stamp_org before insert on public.task_statuses   for each row execute function public.stamp_org_id();

-- ---------------------------------------------------------------------------
-- Seat limit: block an invite when the plan is full.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_seat_limit()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if not public.org_can_add_seat(new.org_id) then
    raise exception 'Seat limit reached for your plan. Upgrade to invite more people.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger invites_seat_guard
  before insert on public.invites
  for each row execute function public.enforce_seat_limit();

-- ---------------------------------------------------------------------------
-- Project progress from its tasks.
-- ---------------------------------------------------------------------------
create or replace function public.recalc_project_progress(p_project_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_total int;
  v_done  int;
begin
  if p_project_id is null then return; end if;

  if (select status from public.projects where id = p_project_id) = 'completed' then
    return;
  end if;

  select count(*), count(*) filter (where ts.is_done)
    into v_total, v_done
  from public.tasks t
  join public.task_statuses ts on ts.id = t.status
  where t.project_id = p_project_id;

  update public.projects
     set progress = case when v_total = 0 then 0
                         else round(v_done::numeric * 100 / v_total) end
   where id = p_project_id;
end;
$$;

create or replace function public.tasks_touch_project_progress()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalc_project_progress(old.project_id);
    return old;
  end if;

  perform public.recalc_project_progress(new.project_id);
  if tg_op = 'UPDATE' and old.project_id is distinct from new.project_id then
    perform public.recalc_project_progress(old.project_id);
  end if;
  return new;
end;
$$;

create trigger tasks_progress_sync
  after insert or delete or update on public.tasks
  for each row execute function public.tasks_touch_project_progress();

-- ---------------------------------------------------------------------------
-- Due dates mirror into the calendar as read-only all-day events.
-- ---------------------------------------------------------------------------
create or replace function public.sync_task_due_event()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.calendar_events where linked_task_id = new.id;

  if new.due_date is not null then
    insert into public.calendar_events (org_id, title, type, start_time, all_day, linked_task_id, linked_deal_id)
    values (new.org_id, 'Task: ' || new.title || ' due', 'task_due', new.due_date, true, new.id, new.deal_id);
  end if;

  return new;
end;
$$;

create trigger tasks_calendar_sync
  after insert or update of due_date, title, deal_id on public.tasks
  for each row execute function public.sync_task_due_event();

create or replace function public.sync_invoice_due_event()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.calendar_events where linked_invoice_id = new.id;

  if new.status <> 'paid' then
    insert into public.calendar_events (org_id, title, type, start_time, all_day, linked_invoice_id)
    values (new.org_id, 'Invoice ' || new.number || ' due — ' || new.client_name, 'invoice_due', new.due_at, true, new.id);
  end if;

  return new;
end;
$$;

create trigger invoices_calendar_sync
  after insert or update of due_at, number, client_name, status on public.invoices
  for each row execute function public.sync_invoice_due_event();

-- ---------------------------------------------------------------------------
-- Deal stage changes: stamp the date and log activity.
-- ---------------------------------------------------------------------------
create or replace function public.deals_stage_changed()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_actor text;
begin
  if old.stage is distinct from new.stage then
    new.stage_entered_at := now();
    select name into v_actor from public.profiles where id = auth.uid();

    insert into public.activities (org_id, type, actor_id, actor_name, message)
    values (
      new.org_id,
      case when new.stage = 'won' then 'deal_won'::public.activity_type
           else 'deal_moved'::public.activity_type end,
      auth.uid(),
      coalesce(v_actor, 'Someone'),
      case when new.stage = 'won'
           then 'won the deal ' || new.title || ' with ' || new.company
           else 'moved ' || new.title || ' to ' || new.stage::text end
    );
  end if;
  return new;
end;
$$;

create trigger deals_stage_change
  before update on public.deals
  for each row execute function public.deals_stage_changed();

-- ---------------------------------------------------------------------------
-- Per-organization invoice numbering: INV-1001, INV-1002, …
-- ---------------------------------------------------------------------------
create or replace function public.set_invoice_number()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_next int;
begin
  if new.number is null or new.number = '' then
    select coalesce(max(nullif(regexp_replace(number, '\D', '', 'g'), '')::int), 1000) + 1
      into v_next
    from public.invoices
    where org_id = new.org_id;

    new.number := 'INV-' || v_next::text;
  end if;
  return new;
end;
$$;

create trigger invoices_set_number
  before insert on public.invoices
  for each row execute function public.set_invoice_number();

-- ---------------------------------------------------------------------------
-- Notify people when work lands on them.
-- ---------------------------------------------------------------------------
create or replace function public.notify_task_assignee()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_task  public.tasks%rowtype;
  v_actor text;
begin
  select * into v_task from public.tasks where id = new.task_id;
  select name into v_actor from public.profiles where id = auth.uid();

  if new.user_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid) then
    insert into public.notifications (org_id, user_id, type, title, body, actor_name)
    values (
      new.org_id, new.user_id, 'task', 'New task assigned',
      coalesce(v_actor, 'Someone') || ' assigned you "' || v_task.title || '"',
      v_actor
    );
  end if;
  return new;
end;
$$;

create trigger task_assignee_notify
  after insert on public.task_assignees
  for each row execute function public.notify_task_assignee();


-- =============================================================================
-- 7. ROW LEVEL SECURITY
-- =============================================================================
-- Two rules run through everything below:
--   1. TENANT ISOLATION — every row is filtered by `org_id = current_org_id()`.
--      One organization can never read or write another's data.
--   2. ROLE RULES — inside an organization, admins do everything; employees
--      are limited to their own work; invoices are admin-only.
--
-- Super admins are deliberately absent from these policies: they cannot read
-- customer business data. Their access is limited to the platform tables and
-- the metadata views in section 8.
-- =============================================================================

alter table public.platform_admins     enable row level security;
alter table public.platform_audit_log  enable row level security;
alter table public.plans               enable row level security;
alter table public.organizations       enable row level security;
alter table public.subscriptions       enable row level security;
alter table public.billing_history     enable row level security;
alter table public.profiles            enable row level security;
alter table public.invites             enable row level security;
alter table public.clients             enable row level security;
alter table public.deals               enable row level security;
alter table public.projects            enable row level security;
alter table public.project_members     enable row level security;
alter table public.task_statuses       enable row level security;
alter table public.tasks               enable row level security;
alter table public.task_assignees      enable row level security;
alter table public.invoices            enable row level security;
alter table public.invoice_line_items  enable row level security;
alter table public.calendar_events     enable row level security;
alter table public.event_attendees     enable row level security;
alter table public.comments            enable row level security;
alter table public.comment_attachments enable row level security;
alter table public.activities          enable row level security;
alter table public.notifications       enable row level security;

-- -------------------------------------------------- platform (super admin) --
create policy "super admins read platform admins"
  on public.platform_admins for select to authenticated
  using (public.is_super_admin() or id = auth.uid());

create policy "super admins manage platform admins"
  on public.platform_admins for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

create policy "super admins read audit log"
  on public.platform_audit_log for select to authenticated
  using (public.is_super_admin());

create policy "super admins write audit log"
  on public.platform_audit_log for insert to authenticated
  with check (public.is_super_admin());

-- Plans are public (the pricing page reads them); only KMG edits them.
create policy "plans readable by all"
  on public.plans for select using (true);

create policy "super admins manage plans"
  on public.plans for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ----------------------------------------------------------- organizations --
-- Members see their own org. Super admins see every org (metadata only —
-- there is no business data on this table).
create policy "members read own org, super admins read all"
  on public.organizations for select to authenticated
  using (id = public.current_org_id() or public.is_super_admin());

create policy "org admins update own org"
  on public.organizations for update to authenticated
  using (id = public.current_org_id() and public.is_admin())
  with check (id = public.current_org_id());

-- Suspending or cancelling an account is a platform action.
create policy "super admins manage organizations"
  on public.organizations for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ----------------------------------------------------------- subscriptions --
create policy "members read own subscription"
  on public.subscriptions for select to authenticated
  using (org_id = public.current_org_id() or public.is_super_admin());

-- Only KMG changes what somebody is paying for (via Stripe webhook or console).
create policy "super admins manage subscriptions"
  on public.subscriptions for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

create policy "owners read own billing history"
  on public.billing_history for select to authenticated
  using ((org_id = public.current_org_id() and public.is_owner()) or public.is_super_admin());

create policy "super admins manage billing history"
  on public.billing_history for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------- profiles --
create policy "read profiles in my org"
  on public.profiles for select to authenticated
  using (org_id = public.current_org_id() or id = auth.uid());

create policy "update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "org admins manage members"
  on public.profiles for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id());

-- ----------------------------------------------------------------- invites --
create policy "org admins manage invites"
  on public.invites for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- ----------------------------------------------------------------- clients --
create policy "read clients in my org"
  on public.clients for select to authenticated
  using (org_id = public.current_org_id());

create policy "org admins manage clients"
  on public.clients for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- ------------------------------------------------------------------- deals --
create policy "read deals I own or admin"
  on public.deals for select to authenticated
  using (org_id = public.current_org_id() and (public.is_admin() or owner_id = auth.uid()));

create policy "org admins manage deals"
  on public.deals for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- ---------------------------------------------------------------- projects --
create policy "read projects I'm in"
  on public.projects for select to authenticated
  using (org_id = public.current_org_id() and (public.is_admin() or public.is_project_member(id)));

create policy "org admins manage projects"
  on public.projects for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

create policy "read project members"
  on public.project_members for select to authenticated
  using (org_id = public.current_org_id());

create policy "org admins manage project members"
  on public.project_members for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- ----------------------------------------------------------- task_statuses --
-- Built-ins (org_id null) are visible to everyone; custom ones stay in-org.
create policy "read statuses"
  on public.task_statuses for select to authenticated
  using (org_id is null or org_id = public.current_org_id());

create policy "create custom statuses"
  on public.task_statuses for insert to authenticated
  with check (built_in = false and org_id = public.current_org_id());

create policy "update custom statuses"
  on public.task_statuses for update to authenticated
  using (built_in = false and org_id = public.current_org_id())
  with check (built_in = false and org_id = public.current_org_id());

create policy "delete custom statuses"
  on public.task_statuses for delete to authenticated
  using (built_in = false and org_id = public.current_org_id());

-- ------------------------------------------------------------------- tasks --
create policy "read tasks assigned to me or in my projects"
  on public.tasks for select to authenticated
  using (
    org_id = public.current_org_id()
    and (
      public.is_admin()
      or public.is_task_assignee(id)
      or (project_id is not null and public.is_project_member(project_id))
    )
  );

create policy "org admins create tasks"
  on public.tasks for insert to authenticated
  with check (org_id = public.current_org_id() and public.is_admin());

-- Employees may update only the tasks assigned to them.
create policy "assignee or admin updates task"
  on public.tasks for update to authenticated
  using (org_id = public.current_org_id() and (public.is_admin() or public.is_task_assignee(id)))
  with check (org_id = public.current_org_id());

create policy "org admins delete tasks"
  on public.tasks for delete to authenticated
  using (org_id = public.current_org_id() and public.is_admin());

create policy "read task assignees"
  on public.task_assignees for select to authenticated
  using (org_id = public.current_org_id());

create policy "org admins manage task assignees"
  on public.task_assignees for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- ---------------------------------------------------------------- invoices --
-- Admin-only, end to end.
create policy "org admins manage invoices"
  on public.invoices for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

create policy "org admins manage invoice line items"
  on public.invoice_line_items for all to authenticated
  using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- --------------------------------------------------------- calendar_events --
create policy "read events in my org"
  on public.calendar_events for select to authenticated
  using (org_id = public.current_org_id());

-- Synced events are written by triggers only; people create meetings/custom.
create policy "create manual events"
  on public.calendar_events for insert to authenticated
  with check (
    org_id = public.current_org_id()
    and type in ('meeting', 'custom')
    and linked_task_id is null
    and linked_invoice_id is null
  );

create policy "creator or admin updates manual events"
  on public.calendar_events for update to authenticated
  using (
    org_id = public.current_org_id()
    and (public.is_admin() or created_by = auth.uid())
    and linked_task_id is null and linked_invoice_id is null
  )
  with check (linked_task_id is null and linked_invoice_id is null);

create policy "creator or admin deletes manual events"
  on public.calendar_events for delete to authenticated
  using (
    org_id = public.current_org_id()
    and (public.is_admin() or created_by = auth.uid())
    and linked_task_id is null and linked_invoice_id is null
  );

create policy "read attendees"
  on public.event_attendees for select to authenticated
  using (org_id = public.current_org_id());

create policy "manage attendees"
  on public.event_attendees for all to authenticated
  using (org_id = public.current_org_id())
  with check (org_id = public.current_org_id());

-- ---------------------------------------------------------------- comments --
create policy "read comments in my org"
  on public.comments for select to authenticated
  using (org_id = public.current_org_id());

create policy "post comments"
  on public.comments for insert to authenticated
  with check (org_id = public.current_org_id() and author_id = auth.uid());

create policy "authors update own comments"
  on public.comments for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy "authors or admins delete comments"
  on public.comments for delete to authenticated
  using (org_id = public.current_org_id() and (author_id = auth.uid() or public.is_admin()));

create policy "read attachments"
  on public.comment_attachments for select to authenticated
  using (org_id = public.current_org_id());

create policy "add attachments to own comments"
  on public.comment_attachments for insert to authenticated
  with check (
    org_id = public.current_org_id()
    and exists (select 1 from public.comments c where c.id = comment_id and c.author_id = auth.uid())
  );

create policy "authors or admins delete attachments"
  on public.comment_attachments for delete to authenticated
  using (
    org_id = public.current_org_id()
    and (public.is_admin()
         or exists (select 1 from public.comments c where c.id = comment_id and c.author_id = auth.uid()))
  );

-- ------------------------------------------------ activities & notifications --
create policy "read activities in my org"
  on public.activities for select to authenticated
  using (org_id = public.current_org_id());

create policy "write activities"
  on public.activities for insert to authenticated
  with check (org_id = public.current_org_id());

create policy "read own notifications"
  on public.notifications for select to authenticated
  using (user_id = auth.uid());

create policy "update own notifications"
  on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "create notifications in my org"
  on public.notifications for insert to authenticated
  with check (org_id = public.current_org_id());


-- =============================================================================
-- 8. SUPER ADMIN VIEWS (metadata only — no customer business data)
-- =============================================================================
-- These power the platform console: who's signed up, what they pay, how many
-- seats they use. Counts only; never the contents of a deal or an invoice.
-- =============================================================================

create or replace view public.admin_organizations
with (security_invoker = true) as
select
  o.id,
  o.name,
  o.slug,
  o.status,
  o.industry,
  o.size,
  o.created_at,
  s.plan_id,
  p.name              as plan_name,
  s.status            as subscription_status,
  s.billing_interval,
  s.seats             as seats_purchased,
  p.seat_limit,
  s.trial_ends_at,
  s.current_period_end,
  (select count(*) from public.profiles pr where pr.org_id = o.id)                       as member_count,
  (select email from public.profiles pr where pr.org_id = o.id and pr.org_role = 'owner' limit 1) as owner_email,
  (select coalesce(sum(bh.amount), 0) from public.billing_history bh
     where bh.org_id = o.id and bh.status = 'paid')                                      as lifetime_value
from public.organizations o
left join public.subscriptions s on s.org_id = o.id
left join public.plans p on p.id = s.plan_id;

create or replace view public.admin_platform_stats
with (security_invoker = true) as
select
  (select count(*) from public.organizations)                                    as total_orgs,
  (select count(*) from public.organizations where status = 'active')            as active_orgs,
  (select count(*) from public.profiles)                                         as total_users,
  (select count(*) from public.subscriptions where status = 'trialing')          as trialing,
  (select count(*) from public.subscriptions where status = 'active')            as paying,
  (select count(*) from public.subscriptions where status = 'past_due')          as past_due,
  (select coalesce(sum(amount), 0) from public.billing_history where status = 'paid') as lifetime_revenue,
  (select coalesce(sum(amount), 0) from public.billing_history
     where status = 'paid' and paid_at >= date_trunc('month', now()))            as revenue_this_month;

revoke all on public.admin_organizations  from anon, authenticated;
revoke all on public.admin_platform_stats from anon, authenticated;
grant select on public.admin_organizations  to authenticated;
grant select on public.admin_platform_stats to authenticated;


-- =============================================================================
-- 9. STORAGE
-- =============================================================================
insert into storage.buckets (id, name, public)
values
  ('avatars',     'avatars',     true),
  ('logos',       'logos',       true),
  ('attachments', 'attachments', false)
on conflict (id) do nothing;

drop policy if exists "public read avatars logos"        on storage.objects;
drop policy if exists "authenticated upload avatars logos" on storage.objects;
drop policy if exists "owners update their objects"      on storage.objects;
drop policy if exists "owners delete their objects"      on storage.objects;
drop policy if exists "authenticated read attachments"   on storage.objects;
drop policy if exists "authenticated upload attachments" on storage.objects;

create policy "public read avatars logos"
  on storage.objects for select
  using (bucket_id in ('avatars', 'logos'));

create policy "authenticated upload avatars logos"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'logos'));

create policy "owners update their objects"
  on storage.objects for update to authenticated
  using (owner = auth.uid());

create policy "owners delete their objects"
  on storage.objects for delete to authenticated
  using (owner = auth.uid());

-- Attachments live under a folder named after the organization, and the
-- policy checks that folder against the caller's org.
create policy "authenticated read attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = public.current_org_id()::text
  );

create policy "authenticated upload attachments"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = public.current_org_id()::text
  );


-- =============================================================================
-- 10. BOOTSTRAP — run this once, after you have signed up
-- =============================================================================
-- Order of operations:
--   1. Run everything above.
--   2. Authentication → Providers → enable Email.
--   3. Sign up with your KMG email through the app (or Auth → Add user).
--   4. Uncomment the block below, put your email in, and run it. That makes
--      you a super admin and removes the customer organization that signup
--      created for you.
--
-- Anyone signing up after this without an invite becomes an OWNER of their
-- own new organization, on a 14-day Starter trial.
-- =============================================================================

/*
do $$
declare
  v_email text := 'you@kazimarketinggroup.co.uk';   -- ← your email here
  v_uid   uuid;
  v_org   uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(v_email);
  if v_uid is null then
    raise exception 'No auth user found for %. Sign up first.', v_email;
  end if;

  -- Drop the organization signup created for this account, if any.
  select org_id into v_org from public.profiles where id = v_uid;
  delete from public.profiles where id = v_uid;
  if v_org is not null then
    delete from public.organizations where id = v_org;
  end if;

  insert into public.platform_admins (id, email, name)
  values (v_uid, v_email, split_part(v_email, '@', 1))
  on conflict (id) do update set is_active = true;

  raise notice 'Super admin ready: %', v_email;
end;
$$;
*/


-- =============================================================================
-- DONE
-- =============================================================================
--  Signup behaviour from here on:
--    • no invite  → new organization created, user becomes OWNER, 14-day trial
--    • invite     → joins that organization as ADMIN or EMPLOYEE
--    • bootstrap  → SUPER ADMIN (platform staff, belongs to no organization)
--
--  Next: copy your Project URL + anon key into .env.local, then swap the
--  bodies of src/services/*.ts for Supabase queries. Hooks and components
--  need no changes — org_id is stamped and enforced by the database.
-- =============================================================================
