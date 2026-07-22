"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/brand";
import { NAV_ITEMS, SECONDARY_NAV, type NavItem } from "./nav-config";
import { useRole } from "@/hooks/use-role";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  const { role } = useRole();
  const visible = (item: NavItem) => item.roles.includes(role);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Wordmark />
      </div>
      <nav className="flex-1 space-y-1 px-3 py-2">
        {[...NAV_ITEMS, ...SECONDARY_NAV].filter(visible).map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50"
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
