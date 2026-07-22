import {
  Bell,
  CalendarDays,
  Building2,
  FileText,
  KanbanSquare,
  LayoutDashboard,
  ListChecks,
  FolderKanban,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types";
import { canAccess, type AccessRole } from "@/lib/route-permissions";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /**
   * Legacy field, kept for the two-value `Role` used across the UI.
   * Visibility is actually decided by ROUTE_ACCESS via `visibleNavItems()` —
   * this stays only so existing callers keep type-checking.
   */
  roles: Role[];
  /** key into pipeline stage counts, if this item shows a count badge */
  countKey?: "deals" | "tasks";
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "employee"] },
  { href: "/deals", label: "Deals", icon: KanbanSquare, roles: ["admin", "employee"], countKey: "deals" },
  { href: "/clients", label: "Clients", icon: Building2, roles: ["admin", "employee"] },
  { href: "/invoices", label: "Invoices", icon: FileText, roles: ["admin"] },
  { href: "/tasks", label: "Tasks", icon: ListChecks, roles: ["admin", "employee"], countKey: "tasks" },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, roles: ["admin", "employee"] },
  { href: "/projects", label: "Projects", icon: FolderKanban, roles: ["admin", "employee"] },
  { href: "/team", label: "Team", icon: Users, roles: ["admin", "employee"] },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/notifications", label: "Notifications", icon: Bell, roles: ["admin", "employee"] },
  { href: "/settings", label: "Settings", icon: Settings, roles: ["admin", "employee"] },
];

/**
 * Nav items this role may actually open, decided by the same map middleware
 * enforces. Hiding a link is a courtesy — ROUTE_ACCESS is the real gate — but
 * the two should never disagree.
 */
export function visibleNavItems(items: NavItem[], role: AccessRole): NavItem[] {
  return items.filter((item) => canAccess(role, item.href));
}
