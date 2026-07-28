"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { PanelLeftClose, PanelLeft, LogOut } from "lucide-react";
import { Wordmark, Logo } from "@/components/brand";
import { NAV_SECTIONS, visibleNavSections, type NavItem } from "./nav-config";
import { useRole } from "@/hooks/use-role";
import { useUIStore } from "@/store/ui-store";
import { useDeals } from "@/hooks/use-deals";
import { useTasks } from "@/hooks/use-tasks";
import { useSession } from "@/components/auth/session-provider";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const { orgRole, currentUser } = useRole();
  const { signOut } = useSession();
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggle = useUIStore((s) => s.toggleSidebar);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const { data: deals } = useDeals();
  const { data: tasks } = useTasks();

  const counts = {
    deals: deals?.filter((d) => d.stage !== "won" && d.stage !== "lost").length,
    tasks: tasks?.filter((t) => t.status !== "done").length,
  };

  const sections = visibleNavSections(NAV_SECTIONS, orgRole);

  // The active item is the one whose href is the LONGEST prefix of the current
  // path — so /dashboard/analytics lights Analytics, not Overview.
  const activeHref = sections
    .flatMap((s) => s.items.map((i) => i.href))
    .filter((href) => pathname === href || pathname.startsWith(href + "/"))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-card/50 lg:flex transition-[width] duration-300",
        collapsed ? "w-[76px]" : "w-64"
      )}
    >
      {/* Header: full logo when open (toggle to its right), favicon when
          collapsed (toggle stacked beneath so both fit the narrow rail). */}
      {collapsed ? (
        <div className="flex flex-col items-center gap-1.5 pt-4">
          <Logo />
          <button
            onClick={toggle}
            aria-label="Expand sidebar"
            title="Expand"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex h-16 items-center justify-between gap-2 px-4">
          <Wordmark />
          <button
            onClick={toggle}
            aria-label="Collapse sidebar"
            title="Collapse"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-2 no-scrollbar">
        {sections.map((section, i) => (
          <div key={section.title ?? `group-${i}`} className={cn(i > 0 && "mt-4")}>
            {/* Section header — a small uppercase label when expanded, a thin
                divider when collapsed so the grouping still reads. */}
            {section.title &&
              (collapsed ? (
                <div className="mx-auto my-2 h-px w-6 bg-border" />
              ) : (
                <p className="px-3 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">
                  {section.title}
                </p>
              ))}
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={item.href === activeHref}
                  collapsed={collapsed}
                  count={item.countKey ? counts[item.countKey] : undefined}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t p-3">
        <div className={cn("flex items-center gap-3 rounded-xl px-2 py-2", collapsed && "justify-center")}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
            {currentUser.name.split(" ").map((n) => n[0]).join("")}
          </span>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{currentUser.name}</p>
              <p className="truncate text-xs capitalize text-muted-foreground">{orgRole}</p>
            </div>
          )}
        </div>
        {/* Sign out lives here now, where the collapse toggle used to be. */}
        <button
          onClick={() => setConfirmLogout(true)}
          title={collapsed ? "Sign out" : undefined}
          className={cn(
            "mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger",
            collapsed && "justify-center"
          )}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        title="Sign out?"
        description="You'll need to sign in again to get back to your workspace."
        confirmLabel="Sign out"
        onConfirm={() => void signOut()}
      />
    </aside>
  );
}

function NavLink({
  item,
  active,
  collapsed,
  count,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  count?: number;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      prefetch
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
        active ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50",
        collapsed && "justify-center"
      )}
      title={collapsed ? item.label : undefined}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active"
          className="absolute inset-0 rounded-xl bg-accent"
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      )}
      <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" />
      {!collapsed && <span className="relative z-10 flex-1">{item.label}</span>}
      {!collapsed && count !== undefined && count > 0 && (
        <span className="relative z-10 rounded-full bg-secondary px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-secondary-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}
