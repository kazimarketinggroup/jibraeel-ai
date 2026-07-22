"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { PanelLeftClose, PanelLeft } from "lucide-react";
import { Wordmark, Logo } from "@/components/brand";
import { NAV_ITEMS, SECONDARY_NAV, type NavItem } from "./nav-config";
import { useRole } from "@/hooks/use-role";
import { useUIStore } from "@/store/ui-store";
import { useDeals } from "@/hooks/use-deals";
import { useTasks } from "@/hooks/use-tasks";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const { role, currentUser } = useRole();
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggle = useUIStore((s) => s.toggleSidebar);

  const { data: deals } = useDeals();
  const { data: tasks } = useTasks();

  const counts = {
    deals: deals?.filter((d) => d.stage !== "won" && d.stage !== "lost").length,
    tasks: tasks?.filter((t) => t.status !== "done").length,
  };

  const visible = (item: NavItem) => item.roles.includes(role);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-card/50 lg:flex transition-[width] duration-300",
        collapsed ? "w-[76px]" : "w-64"
      )}
    >
      <div className={cn("flex h-16 items-center px-4", collapsed ? "justify-center" : "justify-between")}>
        {collapsed ? <Logo /> : <Wordmark />}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2 no-scrollbar">
        {NAV_ITEMS.filter(visible).map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={pathname === item.href || pathname.startsWith(item.href + "/")}
            collapsed={collapsed}
            count={item.countKey ? counts[item.countKey] : undefined}
          />
        ))}

        <div className="my-3 h-px bg-border" />

        {SECONDARY_NAV.filter(visible).map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={pathname === item.href || pathname.startsWith(item.href + "/")}
            collapsed={collapsed}
          />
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
              <p className="truncate text-xs capitalize text-muted-foreground">{role}</p>
            </div>
          )}
        </div>
        <button
          onClick={toggle}
          className={cn(
            "mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            collapsed && "justify-center"
          )}
        >
          {collapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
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
