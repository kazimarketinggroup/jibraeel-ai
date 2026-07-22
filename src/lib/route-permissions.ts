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
export const ROUTE_ACCESS: Record<string, AccessRole[]> = {
  // Everyone in a workspace
  "/dashboard": ["owner", "admin", "employee"],
  "/tasks": ["owner", "admin", "employee"],
  "/calendar": ["owner", "admin", "employee"],
  "/projects": ["owner", "admin", "employee"],
  "/notifications": ["owner", "admin", "employee"],
  "/onboarding": ["owner", "admin", "employee"],

  // Sales lives with owners and admins. Employees take no part in deals, so
  // they don't reach the pipeline or the client list that hangs off it.
  "/deals": ["owner", "admin"],
  "/clients": ["owner", "admin"],

  // Team stays open to everyone: it isn't a read-only page for its own sake,
  // it's how people find colleagues to assign tasks to, add to projects and
  // mention in comments. Managing members is still admin-only, inside.
  "/team": ["owner", "admin", "employee"],

  // Billing and money: admins and owners only. RLS on `invoices` already
  // returns nothing to an employee; this stops them landing on the page.
  "/invoices": ["owner", "admin"],

  // Settings holds company, billing and danger-zone controls. Employees get
  // their own profile page instead.
  "/settings": ["owner", "admin"],
  "/settings/profile": ["owner", "admin", "employee"],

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
