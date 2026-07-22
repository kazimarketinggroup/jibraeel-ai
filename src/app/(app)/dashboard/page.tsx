"use client";

import { CheckCircle2, DollarSign, Layers, User } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { PipelineAreaChart } from "@/components/shared/animated-chart";
import { DistributionBar } from "@/components/shared/distribution-bar";
import { ActivityFeed } from "@/components/shared/activity-feed";
import { UpcomingWidget } from "@/components/calendar/upcoming-widget";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeals } from "@/hooks/use-deals";
import { useTasks } from "@/hooks/use-tasks";
import { useActivities } from "@/hooks/use-notifications";
import { useRole } from "@/hooks/use-role";
import { PIPELINE_GROWTH } from "@/lib/mock-data";
import { DEAL_STAGES } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { isDueToday, isOverdue } from "@/lib/format";

const stageColors: Record<string, string> = {
  lead: "bg-muted-foreground/40",
  qualified: "bg-muted-foreground/60",
  proposal: "bg-foreground/70",
  negotiation: "bg-foreground/85",
  won: "bg-success",
  lost: "bg-danger",
};

export default function DashboardPage() {
  const { role, currentUser, isEmployee } = useRole();
  const { data: deals, isLoading: dealsLoading } = useDeals();
  const { data: tasks, isLoading: tasksLoading } = useTasks();
  const { data: activities } = useActivities();

  // Employees take no part in sales, so no deal data reaches their view —
  // the queries return nothing for them anyway (RLS), but not asking at all
  // keeps the dashboard honest rather than showing a row of zeroes.
  const scopedDeals = isEmployee ? [] : deals;
  const scopedTasks = isEmployee
    ? tasks?.filter((t) => t.assigneeIds.includes(currentUser.id))
    : tasks;

  const pipelineValue =
    scopedDeals
      ?.filter((d) => d.stage !== "won" && d.stage !== "lost")
      .reduce((s, d) => s + d.value, 0) ?? 0;
  const dealsWon = scopedDeals?.filter((d) => d.stage === "won").length ?? 0;
  const activeDeals =
    scopedDeals?.filter((d) => d.stage !== "won" && d.stage !== "lost").length ?? 0;
  const dueToday =
    scopedTasks?.filter((t) => t.status !== "done" && (isDueToday(t.dueDate) || isOverdue(t.dueDate)))
      .length ?? 0;

  // Employee-facing figures: their own workload rather than sales numbers.
  const myOpenTasks = scopedTasks?.filter((t) => t.status !== "done").length ?? 0;
  const completedThisWeek =
    scopedTasks?.filter((t) => {
      if (t.status !== "done") return false;
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return new Date(t.createdAt) >= weekAgo;
    }).length ?? 0;

  const distribution = DEAL_STAGES.map((s) => ({
    label: s.label,
    value: scopedDeals?.filter((d) => d.stage === s.id).length ?? 0,
    color: stageColors[s.id],
  })).filter((s) => s.value > 0);

  const loading = dealsLoading || tasksLoading;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Good ${greeting()}, ${currentUser.name.split(" ")[0]}`}
        subtitle={
          isEmployee
            ? "Here's what's on your plate today."
            : "Here's how your business is performing."
        }
        action={
          isEmployee ? (
            <Badge variant="muted" className="gap-1.5 py-1">
              <User className="h-3 w-3" /> Personal view
            </Badge>
          ) : undefined
        }
      />

      {/* KPI row */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <div
          className={cn(
            "grid gap-4 sm:grid-cols-2",
            isEmployee ? "lg:grid-cols-3" : "lg:grid-cols-4"
          )}
        >
          {isEmployee ? (
            // An employee's day is tasks and projects, not pipeline.
            <>
              <KpiCard index={0} label="My open tasks" value={myOpenTasks} />
              <KpiCard index={1} label="Due today" value={dueToday} />
              <KpiCard index={2} label="Completed this week" value={completedThisWeek} />
            </>
          ) : (
            <>
              <KpiCard
                index={0}
                label="Pipeline value"
                value={pipelineValue}
                format={(n) => formatCurrency(n)}
                trend={12}
                sparkline={[3, 5, 4, 6, 7, 6, 8, 9]}
              />
              <KpiCard index={1} label="Deals won" value={dealsWon} trend={8} sparkline={[1, 2, 2, 3, 3, 4, 4, 5]} />
              <KpiCard index={2} label="Active deals" value={activeDeals} trend={-3} sparkline={[6, 5, 6, 7, 6, 6, 5, 5]} />
              <KpiCard index={3} label="Tasks due today" value={dueToday} trend={0} sparkline={[2, 1, 3, 2, 4, 3, 2, 3]} />
            </>
          )}
        </div>
      )}

      {/* Pipeline charts are sales reporting — nothing for an employee here. */}
      {!isEmployee && (
      <div className="grid gap-6 lg:grid-cols-3">
        {/* pipeline growth */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Pipeline growth</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Total pipeline value over time</p>
            </div>
            <Badge variant="success">+12% this quarter</Badge>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64" />
            ) : (
              <PipelineAreaChart data={PIPELINE_GROWTH} xKey="month" yKey="value" />
            )}
          </CardContent>
        </Card>

        {/* stage distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Deal stages</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Distribution across the pipeline</p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-40" />
            ) : distribution.length ? (
              <DistributionBar segments={distribution} />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">No deals yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
      )}

      {/* activity + upcoming */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activities && activities.length > 0 ? (
              <ActivityFeed activities={activities} />
            ) : (
              <EmptyState icon={Layers} title="No activity yet" description="Actions across your workspace will show up here." />
            )}
          </CardContent>
        </Card>

        <UpcomingWidget />
      </div>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}
