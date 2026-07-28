import type { OrgRole } from "./types";

/** Roles that can appear in the access map, including platform staff. */
export type AccessRole = OrgRole | "super_admin";

/**
 * Who may open which route — the single source of truth.
 *
 * This governs *reaching a page*. What you can see once you're there is a
 * separate, narrower question answered by RLS — and the two are kept in step
 * deliberately. A role removed from a route here should also lose its SELECT
 * policy on the underlying table, so a hand-written API call is refused the
 * same data the page would have shown.
 *
 * Matching is longest-prefix, so `/invoices/new` inherits `/invoices` unless
 * it's listed explicitly.
 */
const ALL: AccessRole[] = ["owner", "admin", "employee"];
const STAFF: AccessRole[] = ["owner", "admin"];

export const ROUTE_ACCESS: Record<string, AccessRole[]> = {
  // Dashboard — everyone in a workspace.
  "/dashboard": ALL,
  "/dashboard/analytics": ALL,
  "/dashboard/activity": ALL,
  "/dashboard/quick-actions": ALL,

  // Workspace — everyone.
  "/tasks": ALL,
  "/projects": ALL,
  "/notes": ALL,
  "/notifications": ALL,
  "/onboarding": ALL,

  // CRM / sales — owners and admins only. Employees take no part in deals,
  // so they don't reach the pipeline, the client list, or proposals.
  "/clients": STAFF,
  "/deals": STAFF,
  "/proposals": STAFF,

  // Team — open to everyone: it's how people find colleagues to assign work
  // to and mention. Managing members/roles/invites is still admin-only inside.
  "/team": ALL,
  "/team/roles": ALL,
  "/team/invitations": ALL,

  // Finance — money is admins and owners only.
  "/invoices": STAFF,
  "/payments": STAFF,
  "/subscriptions": STAFF,

  // Support — everyone can reach help.
  "/support/chat": ALL,
  "/support/tickets": ALL,

  // Settings — company/billing/integrations are staff; profile and
  // preferences are personal, so everyone gets those.
  "/settings": STAFF,
  "/settings/profile": ALL,
  "/settings/preferences": ALL,
  "/settings/billing": STAFF,
  "/settings/integrations": STAFF,

  // Platform console — nothing to do with workspace roles.
  "/admin": ["super_admin"],
};

/** Routes reachable without signing in. */
export const PUBLIC_ROUTES = [
  "/",
  "/pricing",
  "/login",
  "/signup",
  "/invite",
  "/auth",
  "/account-locked",
];

/**
 * The roles allowed on a path, or null when the path isn't governed here
 * (marketing pages, assets).
 */
export function allowedRolesFor(pathname: string): AccessRole[] | null {
  let match: string | null = null;

  for (const route of Object.keys(ROUTE_ACCESS)) {
    if (pathname === route || pathname.startsWith(`${route}/`)) {
      // Longest match wins, so /settings/profile beats /settings.
      if (!match || route.length > match.length) match = route;
    }
  }

  return match ? ROUTE_ACCESS[match] : null;
}

/** Can this role open this path? */
export function canAccess(role: AccessRole, pathname: string): boolean {
  const allowed = allowedRolesFor(pathname);
  if (!allowed) return true; // ungoverned — public or unknown
  return allowed.includes(role);
}

/** Where to send someone who lands somewhere they shouldn't. */
export function fallbackRouteFor(role: AccessRole): string {
  return role === "super_admin" ? "/admin" : "/dashboard";
}
