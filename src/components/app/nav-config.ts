import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CreditCard,
  FileSignature,
  FileText,
  FolderKanban,
  Headset,
  KanbanSquare,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  MessagesSquare,
  Notebook,
  Plug,
  RefreshCw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Ticket,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
  Zap,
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
  /** key into the sidebar count map, if this item shows a count badge */
  countKey?: "deals" | "tasks" | "chat";
}

/** A titled group of nav items. A null title renders the items with no header. */
export interface NavSection {
  title: string | null;
  icon?: LucideIcon;
  items: NavItem[];
}

const all: Role[] = ["admin", "employee"];

/**
 * The sidebar, grouped into sections. Visibility per role is still decided by
 * ROUTE_ACCESS through `visibleNavItems()`; a section with no visible items
 * hides itself.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutGrid, roles: all },
      { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3, roles: all },
      { href: "/dashboard/activity", label: "Recent Activity", icon: Activity, roles: all },
      { href: "/dashboard/quick-actions", label: "Quick Actions", icon: Zap, roles: all },
    ],
  },
  {
    // Chat sits right under Dashboard as a standalone top-level item.
    title: null,
    items: [{ href: "/chat", label: "Chat", icon: MessagesSquare, roles: all, countKey: "chat" }],
  },
  {
    title: "CRM",
    icon: Building2,
    items: [
      { href: "/clients", label: "Clients", icon: Building2, roles: all },
      { href: "/deals", label: "Deals", icon: KanbanSquare, roles: ["admin"], countKey: "deals" },
      { href: "/proposals", label: "Proposals", icon: FileSignature, roles: ["admin"] },
    ],
  },
  {
    title: "Workspace",
    icon: FolderKanban,
    items: [
      { href: "/projects", label: "Projects", icon: FolderKanban, roles: all },
      { href: "/tasks", label: "Tasks", icon: ListChecks, roles: all, countKey: "tasks" },
      { href: "/notes", label: "Notes", icon: Notebook, roles: all },
    ],
  },
  {
    title: "Team",
    icon: Users,
    items: [
      { href: "/team", label: "Members", icon: Users, roles: all },
      { href: "/team/roles", label: "Roles", icon: ShieldCheck, roles: all },
      { href: "/team/invitations", label: "Invitations", icon: UserPlus, roles: all },
    ],
  },
  {
    title: "Finance",
    icon: Wallet,
    items: [
      { href: "/invoices", label: "Invoices", icon: FileText, roles: ["admin"] },
      { href: "/payments", label: "Payments", icon: CreditCard, roles: ["admin"] },
      { href: "/subscriptions", label: "Subscriptions", icon: RefreshCw, roles: ["admin"] },
    ],
  },
  {
    title: "Support",
    icon: Headset,
    items: [
      { href: "/support/tickets", label: "Tickets", icon: Ticket, roles: all },
    ],
  },
  {
    title: null,
    items: [{ href: "/notifications", label: "Notifications", icon: Bell, roles: all }],
  },
  {
    title: "Settings",
    icon: Settings,
    items: [
      { href: "/settings", label: "Company", icon: Building2, roles: ["admin"] },
      { href: "/settings/profile", label: "Profile", icon: UserCircle, roles: all },
      { href: "/settings/billing", label: "Billing", icon: CreditCard, roles: ["admin"] },
      { href: "/settings/integrations", label: "Integrations", icon: Plug, roles: ["admin"] },
      { href: "/settings/preferences", label: "Preferences", icon: SlidersHorizontal, roles: all },
    ],
  },
];

/**
 * Nav items this role may actually open, decided by the same map middleware
 * enforces. Hiding a link is a courtesy — ROUTE_ACCESS is the real gate — but
 * the two should never disagree.
 */
export function visibleNavItems(items: NavItem[], role: AccessRole): NavItem[] {
  return items.filter((item) => canAccess(role, item.href));
}

/** Sections with their items filtered by role; empty sections are dropped. */
export function visibleNavSections(
  sections: NavSection[],
  role: AccessRole
): NavSection[] {
  return sections
    .map((s) => ({ ...s, items: visibleNavItems(s.items, role) }))
    .filter((s) => s.items.length > 0);
}
