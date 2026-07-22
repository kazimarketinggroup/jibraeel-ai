"use client";

import { Crown, ShieldCheck, User } from "lucide-react";
import { useRole } from "@/hooks/use-role";
import { cn } from "@/lib/utils";

/**
 * Shows the signed-in user's real role. Roles now come from the database and
 * are enforced by RLS, so there is nothing to switch between here.
 */
export function RoleSwitcher() {
  const { orgRole, organization, loading } = useRole();

  if (loading) return null;

  const meta = {
    owner: { label: "Owner", icon: Crown },
    admin: { label: "Admin", icon: ShieldCheck },
    employee: { label: "Employee", icon: User },
  }[orgRole];

  const Icon = meta.icon;

  return (
    <span
      title={organization ? `${organization.name} · ${meta.label}` : meta.label}
      className={cn(
        "hidden items-center gap-1.5 rounded-full border bg-background/60 px-2.5 py-1.5 text-xs font-medium sm:flex"
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{meta.label}</span>
    </span>
  );
}
