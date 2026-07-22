"use client";

import { useRole } from "@/hooks/use-role";
import type { Role } from "@/lib/types";

/**
 * Conditionally renders children only when the current user's role is allowed.
 * Client-side gate that mirrors the middleware route stubs.
 */
export function RequireRole({
  allow,
  children,
  fallback = null,
}: {
  allow: Role[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { role } = useRole();
  if (!allow.includes(role)) return <>{fallback}</>;
  return <>{children}</>;
}
