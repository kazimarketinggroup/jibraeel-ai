-- =============================================================================
-- Public lookup for the invite acceptance page
-- =============================================================================
-- Run this in the Supabase SQL Editor.
--
-- WHY
--   /invite/[token] is opened by someone who has no account yet, so they're
--   anonymous. RLS keeps `invites` admin-only, so they can't read their own
--   invitation to see who it's from.
--
--   This SECURITY DEFINER function is the narrow exception: given a token, it
--   returns just enough to render the page. It never lists invites, and a
--   wrong token returns nothing — so the token itself stays the secret.
-- =============================================================================

drop function if exists public.get_invite_preview(text);

create or replace function public.get_invite_preview(p_token text)
returns table (
  email             text,
  org_role          public.org_role,
  organization_name text,
  inviter_name      text,
  expires_at        timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    i.email,
    i.org_role,
    o.name  as organization_name,
    p.name  as inviter_name,
    i.expires_at
  from public.invites i
  join public.organizations o on o.id = i.org_id
  left join public.profiles p on p.id = i.invited_by
  where i.token = p_token
    and i.accepted_at is null
    and i.expires_at > now()
  limit 1;
$$;

-- Anonymous visitors need this; that's the whole point.
grant execute on function public.get_invite_preview(text) to anon, authenticated;

-- =============================================================================
-- Verify
-- =============================================================================
--   select * from public.get_invite_preview('paste-a-real-token-here');
--
-- A valid, unexpired, unaccepted token returns one row. Anything else returns
-- nothing.
-- =============================================================================
