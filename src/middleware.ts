import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { canAccess, type AccessRole } from "@/lib/route-permissions";

/** Signed-in users only. */
const APP_ROUTES = [
  "/dashboard",
  "/deals",
  "/clients",
  "/proposals",
  "/invoices",
  "/payments",
  "/subscriptions",
  "/tasks",
  "/projects",
  "/notes",
  "/team",
  "/support",
  "/chat",
  "/settings",
  "/notifications",
  "/onboarding",
];

/** KMG platform staff only. */
const ADMIN_ROUTES = ["/admin"];

/** Signed-in users get bounced away from these. */
const AUTH_ROUTES = ["/login", "/signup"];

/**
 * Caches "is this user platform staff?" so we don't hit the database on every
 * single navigation — that lookup was the main source of the sluggishness.
 * The value only changes when someone is promoted, which is rare.
 *
 * SECURITY: the cached value is bound to the user id it was computed for
 * (`<userId>:1` / `<userId>:0`) and is only trusted when that id matches the
 * current session. A bare "1" here was a privilege-escalation bug: it survived
 * sign-out and applied to whoever logged in next on the same browser, handing
 * a normal signup the admin console. Never store this unbound.
 */
const ROLE_COOKIE = "df_platform";

/**
 * The signed-in user's workspace role, cached the same way — and bound to the
 * user id for the same reason. A stale role must never carry into another
 * person's session.
 */
const ORG_ROLE_COOKIE = "df_role";

/**
 * Read a per-user cached flag. Returns the cached value only when it was
 * written for this exact user; anything else (bare legacy value, a different
 * user's id, malformed) is treated as a miss so we re-check the database.
 */
function readUserBoundCookie(
  raw: string | undefined,
  userId: string
): string | null {
  if (!raw) return null;
  const sep = raw.indexOf(":");
  if (sep === -1) return null; // legacy unbound value — do not trust
  if (raw.slice(0, sep) !== userId) return null; // belongs to someone else
  return raw.slice(sep + 1);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAppRoute = APP_ROUTES.some((r) => pathname.startsWith(r));
  const isAdminRoute = ADMIN_ROUTES.some((r) => pathname.startsWith(r));
  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r));

  // Marketing pages and assets need no session work at all.
  if (!isAppRoute && !isAdminRoute && !isAuthRoute) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  // Without credentials there's no session to check — let the request through
  // rather than crashing every route.
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Authenticate the token against the Supabase auth server rather than
  // trusting the cookie as-is. This costs a round-trip per request but means a
  // forged or tampered cookie can't put a fake user.id in front of the
  // super-admin gate below. RLS already re-verifies at the database, so this
  // is defence-in-depth for the middleware layer specifically.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (isAppRoute || isAdminRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      const redirect = NextResponse.redirect(url);
      // Never let a cached role outlive the session it belonged to.
      redirect.cookies.delete(ROLE_COOKIE);
      redirect.cookies.delete(ORG_ROLE_COOKIE);
      return redirect;
    }
    return response;
  }

  // Resolve platform-staff status from the cookie when we can, but only if it
  // was cached for THIS user — a cookie from a previous session must never
  // decide the current one. Otherwise ask the database.
  const cached = readUserBoundCookie(
    request.cookies.get(ROLE_COOKIE)?.value,
    user.id
  );
  let isSuperAdmin: boolean;

  if (cached === "1" || cached === "0") {
    isSuperAdmin = cached === "1";
  } else {
    const { data: platformAdmin } = await supabase
      .from("platform_admins")
      .select("id")
      .eq("id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    isSuperAdmin = !!platformAdmin;
    response.cookies.set(ROLE_COOKIE, `${user.id}:${isSuperAdmin ? "1" : "0"}`, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60, // an hour is plenty; it re-checks after that
    });
  }

  if (isAdminRoute && !isSuperAdmin) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Note: the workspace suspended/expired check deliberately does NOT live
  // here. It would mean a database round-trip on every navigation, which is
  // what made the app sluggish before. Enforcement is already in two places
  // that cost nothing per-request: RLS returns no rows for a locked
  // workspace, and AppShell renders the lock screen instead of the app.

  // Role-based route access. Sidebar hiding is a courtesy; this is the gate.
  if (isAppRoute && !isSuperAdmin) {
    // Same user-binding rule as the platform-staff cookie: only trust a role
    // that was cached for this exact user.
    const cachedRole = readUserBoundCookie(
      request.cookies.get(ORG_ROLE_COOKIE)?.value,
      user.id
    ) as AccessRole | null;

    let role: AccessRole | undefined = cachedRole ?? undefined;

    if (!role) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("org_role")
        .eq("id", user.id)
        .maybeSingle();

      role = (profile?.org_role as AccessRole) ?? "employee";
      response.cookies.set(ORG_ROLE_COOKIE, `${user.id}:${role}`, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 10 * 60, // short, so a promotion takes effect quickly
      });
    }

    if (!canAccess(role, pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = "/access-denied";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  // Platform staff belong on the console, not inside a customer workspace.
  if (isSuperAdmin && isAppRoute) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  if (isAuthRoute) {
    return NextResponse.redirect(
      new URL(isSuperAdmin ? "/admin" : "/dashboard", request.url)
    );
  }

  return response;
}

export const config = {
  // Only run on routes that actually need a session check.
  matcher: [
    "/dashboard/:path*",
    "/deals/:path*",
    "/clients/:path*",
    "/proposals/:path*",
    "/invoices/:path*",
    "/payments/:path*",
    "/subscriptions/:path*",
    "/tasks/:path*",
    "/projects/:path*",
    "/notes/:path*",
    "/team/:path*",
    "/support/:path*",
    "/chat/:path*",
    "/settings/:path*",
    "/notifications/:path*",
    "/onboarding/:path*",
    "/admin/:path*",
    "/login",
    "/signup",
  ],
};
