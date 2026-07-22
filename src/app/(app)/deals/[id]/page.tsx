"use client";

import Link from "next/link";
import { ArrowLeft, Building2, Mail, User } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DealStageBadge, PriorityBadge, TaskStatusBadge } from "@/components/shared/status-badge";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { ProgressBar } from "@/components/shared/progress-bar";
import { useDeals } from "@/hooks/use-deals";
import { useTasks } from "@/hooks/use-tasks";
import { memberName } from "@/lib/lookups";
import { formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";

export default function DealDetailPage({ params }: { params: { id: string } }) {
  const { data: deals, isLoading } = useDeals();
  const { data: tasks } = useTasks();
  const deal = deals?.find((d) => d.id === params.id);
  const dealTasks = tasks?.filter((t) => t.dealId === params.id) ?? [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" asChild>
          <Link href="/deals">
            <ArrowLeft className="h-4 w-4" /> Back to deals
          </Link>
        </Button>
        <p className="text-muted-foreground">Deal not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/deals">
          <ArrowLeft className="h-4 w-4" /> Deals
        </Link>
      </Button>

      <PageHeader
        title={deal.title}
        subtitle={deal.company}
        action={<DealStageBadge stage={deal.stage} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="text-4xl font-bold tabular-nums">{formatCurrency(deal.value)}</div>
            {deal.probability !== undefined && (
              <div>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="text-muted-foreground">Win probability</span>
                  <span className="font-medium">{deal.probability}%</span>
                </div>
                <ProgressBar value={deal.probability} />
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Info icon={User} label="Owner" value={memberName(deal.ownerId)} />
              {deal.contactName && <Info icon={User} label="Contact" value={deal.contactName} />}
              <Info icon={Building2} label="Company" value={deal.company} />
              {deal.contactEmail && <Info icon={Mail} label="Email" value={deal.contactEmail} />}
            </div>
            {deal.notes && (
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">Notes</p>
                <p className="text-sm">{deal.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Linked tasks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {dealTasks.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No linked tasks.</p>
            ) : (
              dealTasks.map((t) => (
                <div key={t.id} className="rounded-xl border p-3">
                  <p className="text-sm font-medium">{t.title}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <PriorityBadge priority={t.priority} />
                    <TaskStatusBadge status={t.status} />
                  </div>
                </div>
              ))
            )}
            <div className="pt-2 text-xs text-muted-foreground">
              Created {dateLabel(deal.createdAt)}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
