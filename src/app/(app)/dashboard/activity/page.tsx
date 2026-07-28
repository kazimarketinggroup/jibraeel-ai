"use client";

import { Activity as ActivityIcon } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ActivityFeed } from "@/components/shared/activity-feed";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useActivities } from "@/hooks/use-notifications";

export default function ActivityPage() {
  const { data: activities, isLoading } = useActivities();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recent Activity"
        subtitle="Everything happening across your workspace, newest first."
      />
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : activities && activities.length > 0 ? (
            <ActivityFeed activities={activities} />
          ) : (
            <EmptyState
              icon={ActivityIcon}
              title="No activity yet"
              description="Deals, tasks, invoices and team changes will show up here as they happen."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
