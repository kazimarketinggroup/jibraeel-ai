"use client";

import {
  Bell,
  CheckCheck,
  DollarSign,
  FileText,
  FolderKanban,
  KanbanSquare,
  Settings2,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
} from "@/hooks/use-notifications";
import type { AppNotification, NotificationType } from "@/lib/types";
import { dayGroupLabel, relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const typeIcon: Record<NotificationType, typeof Bell> = {
  deal: KanbanSquare,
  task: FileText,
  invoice: DollarSign,
  project: FolderKanban,
  team: Users,
  system: Settings2,
};

export default function NotificationsPage() {
  const { data: notifications, isLoading } = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  const unread = notifications?.filter((n) => !n.read).length ?? 0;

  // Group by day label
  const groups = (notifications ?? []).reduce<Record<string, AppNotification[]>>((acc, n) => {
    const key = dayGroupLabel(n.createdAt);
    (acc[key] ??= []).push(n);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `You have ${unread} unread` : "You're all caught up"}
        action={
          unread > 0 ? (
            <Button variant="outline" onClick={() => markAll.mutate()}>
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : notifications && notifications.length > 0 ? (
        <div className="space-y-8">
          {Object.entries(groups).map(([day, items]) => (
            <div key={day}>
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {day}
              </p>
              <div className="space-y-2">
                {items.map((n) => {
                  const Icon = typeIcon[n.type];
                  return (
                    <button
                      key={n.id}
                      onClick={() => !n.read && markRead.mutate(n.id)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-xl border bg-card p-4 text-left transition-colors hover:bg-accent/40",
                        !n.read && "border-l-2 border-l-foreground"
                      )}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{n.title}</p>
                          {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-foreground" />}
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{relativeTime(n.createdAt)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={Bell} title="No notifications" description="When something happens, you'll see it here." />
      )}
    </div>
  );
}
