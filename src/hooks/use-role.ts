"use client";

import { useSession } from "@/components/auth/session-provider";
import type { Role, User } from "@/lib/types";

/**
 * The current user's identity and permissions, read from their real profile.
 *
 * `role` stays a two-value union ('admin' | 'employee') so every existing
 * component keeps working: owners and org admins both map to 'admin'.
 * Use `orgRole` when you need to tell an owner apart from an admin — for
 * example billing, which only the owner controls.
 */
export function useRole() {
  const { profile, organization, isSuperAdmin, loading } = useSession();

  const orgRole = profile?.org_role ?? "employee";
  // Owners and admins share the same in-app powers.
  const role: Role = orgRole === "employee" ? "employee" : "admin";

  const currentUser: User = {
    id: profile?.id ?? "",
    name: profile?.name ?? "",
    email: profile?.email ?? "",
    avatarUrl: profile?.avatar_url ?? undefined,
    role,
  };

  return {
    role,
    orgRole,
    currentUser,
    organization,
    isAdmin: role === "admin",
    isEmployee: role === "employee",
    isOwner: orgRole === "owner",
    isSuperAdmin,
    loading,
    can: (allowed: Role[]) => allowed.includes(role),
  };
}
