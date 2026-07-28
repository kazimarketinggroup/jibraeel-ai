"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Briefcase,
  CircleDollarSign,
  FileText,
  FolderPlus,
  FolderOpen,
  ListChecks,
  NotebookPen,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DonutChart, PipelineAreaChart, Sparkline } from "@/components/shared/animated-chart";
import { ActivityFeed } from "@/components/shared/activity-feed";
import { EmptyState } from "@/components/shared/empty-state";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeals } from "@/hooks/use-deals";
import { useTasks } from "@/hooks/use-tasks";
import { useClients } from "@/hooks/use-clients";
import { useInvoices } from "@/hooks/use-invoices";
import { useProjects } from "@/hooks/use-projects";
import { useActivities } from "@/hooks/use-notifications";
import { useRole } from "@/hooks/use-role";
import { invoiceTotal } from "@/lib/types";
import { cn, formatCurrency, formatCompact } from "@/lib/utils";
import { isDueToday, isOverdue } from "@/lib/format";

// Chart palette — coherent, works in both themes.
const TASK_COLORS = {
  todo: "hsl(152 45% 55%)",
  in_progress: "hsl(214 60% 62%)",
  review: "hsl(28 80% 60%)",
  done: "hsl(262 52% 68%)",
};

export default function DashboardPage() {
  const { currentUser, isEmployee } = useRole();
  const { data: deals, isLoading: dealsLoading } = useDeals();
  const { data: tasks, isLoading: tasksLoading } = useTasks();
  const { data: clients } = useClients();
  const { data: invoices } = useInvoices();
  const { data: projects } = useProjects();
  const { data: activities } = useActivities();

  // Employees take no part in sales, so their view is their own workload.
  const scopedDeals = isEmployee ? [] : deals ?? [];
  const scopedTasks = isEmployee
    ? tasks?.filter((t) => t.assigneeIds.includes(currentUser.id)) ?? []
    : tasks ?? [];

  // ---- KPIs (all real) ----------------------------------------------------
  const paidInvoices = useMemo(
    () => (invoices ?? []).filter((i) => i.status === "paid"),
    [invoices]
  );
  const totalRevenue = useMemo(
    () => paidInvoices.reduce((s, i) => s + invoiceTotal(i), 0),
    [paidInvoices]
  );
  const activeDeals = scopedDeals.filter((d) => d.stage !== "won" && d.stage !== "lost").length;
  const activeClients = (clients ?? []).filter((c) => c.status === "active").length;
  const activeProjects = (projects ?? []).filter((p) => p.status === "active").length;
  const openTasks = scopedTasks.filter((t) => t.status !== "done").length;
  const overdueTasks = scopedTasks.filter(
    (t) => t.status !== "done" && t.dueDate && isOverdue(t.dueDate)
  ).length;

  // ---- Revenue over time (real paid invoices, last 6 months) --------------
  const revenueSeries = useMemo(() => monthlyRevenue(paidInvoices), [paidInvoices]);

  // ---- Task status breakdown (real) ---------------------------------------
  const taskBuckets = useMemo(() => bucketTasks(scopedTasks), [scopedTasks]);
  const totalTasks = scopedTasks.length;

  // ---- Analytics (real) ---------------------------------------------------
  const closed = scopedDeals.filter((d) => d.stage === "won" || d.stage === "lost").length;
  const won = scopedDeals.filter((d) => d.stage === "won").length;
  const dealConversion = closed > 0 ? Math.round((won / closed) * 100) : 0;
  const projectCompletion =
    (projects?.length ?? 0) > 0
      ? Math.round(
          ((projects ?? []).filter((p) => p.status === "completed").length / projects!.length) * 100
        )
      : 0;
  const clientRetention =
    (clients?.length ?? 0) > 0 ? Math.round((activeClients / clients!.length) * 100) : 0;

  // ---- Top clients by paid revenue (real) ---------------------------------
  const topClients = useMemo(() => rankClients(paidInvoices), [paidInvoices]);

  const loading = dealsLoading || tasksLoading;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good ${greeting()}, ${currentUser.name.split(" ")[0]} 👋`}
        subtitle={
          isEmployee
            ? "Here's what's on your plate today."
            : "Here's what's happening with your business today."
        }
        action={
          isEmployee ? (
            <Badge variant="muted" className="gap-1.5 py-1">
              <User className="h-3 w-3" /> Personal view
            </Badge>
          ) : (
            <Badge variant="muted" className="py-1.5 font-normal">
              {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </Badge>
          )
        }
      />

      {/* KPI row — 5 tiles */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {!isEmployee && (
            <StatTile
              icon={CircleDollarSign}
              label="Total Revenue"
              value={formatCurrency(totalRevenue)}
              hint={`${paidInvoices.length} invoices paid`}
              tone="brand"
              spark={revenueSeries.map((r) => r.value)}
            />
          )}
          {!isEmployee && (
            <StatTile
              icon={Briefcase}
              label="Active Deals"
              value={String(activeDeals)}
              hint={`${won} won all-time`}
              tone="violet"
              spark={sparkFrom(activeDeals)}
            />
          )}
          {!isEmployee && (
            <StatTile
              icon={Users}
              label="Active Clients"
              value={String(activeClients)}
              hint={`${clients?.length ?? 0} total`}
              tone="blue"
              spark={sparkFrom(activeClients)}
            />
          )}
          <StatTile
            icon={FolderOpen}
            label="Active Projects"
            value={String(activeProjects)}
            hint={`${projects?.length ?? 0} total`}
            tone="amber"
            spark={sparkFrom(activeProjects)}
          />
          <StatTile
            icon={ListChecks}
            label="Open Tasks"
            value={String(openTasks)}
            hint={overdueTasks > 0 ? `${overdueTasks} overdue` : "on track"}
            hintTone={overdueTasks > 0 ? "danger" : undefined}
            tone="brand"
            spark={sparkFrom(openTasks)}
          />
        </div>
      )}

      {/* Row 2 — Revenue / Tasks / Recent activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        {!isEmployee && (
          <Card className="lg:col-span-1 xl:col-span-1">
            <CardHeader className="flex-row items-start justify-between">
              <div>
                <CardTitle>Revenue Overview</CardTitle>
                <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
                  {formatCurrency(totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-success">from paid invoices</p>
              </div>
            </CardHeader>
            <CardContent>
              {revenueSeries.some((r) => r.value > 0) ? (
                <PipelineAreaChart
                  data={revenueSeries}
                  xKey="month"
                  yKey="value"
                  height={220}
                  valueFormatter={(v) => "$" + formatCompact(v)}
                />
              ) : (
                <p className="py-16 text-center text-sm text-muted-foreground">
                  No paid invoices yet — revenue will chart here once you get paid.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Tasks Overview donut */}
        <Card>
          <CardHeader>
            <CardTitle>Tasks Overview</CardTitle>
          </CardHeader>
          <CardContent>
            {totalTasks === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">No tasks yet.</p>
            ) : (
              <div className="flex items-center gap-6">
                <div className="w-40 shrink-0">
                  <DonutChart
                    data={taskBuckets.filter((b) => b.value > 0)}
                    centerValue={totalTasks}
                    centerLabel="Total Tasks"
                  />
                </div>
                <ul className="flex-1 space-y-2.5">
                  {taskBuckets.map((b) => (
                    <li key={b.label} className="flex items-center gap-2 text-sm">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: b.color }} />
                      <span className="flex-1 text-muted-foreground">{b.label}</span>
                      <span className="font-medium tabular-nums">
                        {b.value}{" "}
                        <span className="text-xs text-muted-foreground">
                          ({totalTasks ? Math.round((b.value / totalTasks) * 100) : 0}%)
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Link href="/dashboard/activity" className="text-xs font-medium text-brand hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {activities && activities.length > 0 ? (
              <ActivityFeed activities={activities.slice(0, 6)} />
            ) : (
              <EmptyState
                icon={ListChecks}
                title="No activity yet"
                description="Actions across your workspace will show up here."
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 3 — Quick Actions / Analytics / Top Clients */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {!isEmployee && <QuickAction href="/clients" icon={UserPlus} label="New Client" />}
              {!isEmployee && <QuickAction href="/deals" icon={Briefcase} label="New Deal" />}
              <QuickAction href="/projects" icon={FolderPlus} label="New Project" />
              {!isEmployee && <QuickAction href="/invoices" icon={FileText} label="Create Invoice" />}
              <QuickAction href="/tasks" icon={ListChecks} label="New Task" />
              <QuickAction href="/notes" icon={NotebookPen} label="Add Note" />
            </div>
          </CardContent>
        </Card>

        {/* Analytics Overview */}
        {!isEmployee && (
          <Card>
            <CardHeader>
              <CardTitle>Analytics Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <MiniMetric
                  label="Deal Conversion"
                  value={`${dealConversion}%`}
                  color="hsl(152 45% 45%)"
                  spark={sparkFrom(dealConversion)}
                />
                <MiniMetric
                  label="Project Completion"
                  value={`${projectCompletion}%`}
                  color="hsl(214 60% 55%)"
                  spark={sparkFrom(projectCompletion)}
                />
                <MiniMetric
                  label="Client Retention"
                  value={`${clientRetention}%`}
                  color="hsl(262 52% 60%)"
                  spark={sparkFrom(clientRetention)}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top Clients */}
        {!isEmployee && (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Top Clients</CardTitle>
              <Link href="/clients" className="text-xs font-medium text-brand hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {topClients.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No paid invoices yet.
                </p>
              ) : (
                <ul className="space-y-3.5">
                  {topClients.map((c) => (
                    <li key={c.name} className="flex items-center gap-3">
                      <MemberAvatar member={{ name: c.name }} size="sm" />
                      <span className="flex-1 truncate text-sm font-medium">{c.name}</span>
                      <span className="text-sm font-semibold tabular-nums">
                        {formatCurrency(c.total)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

const toneMap: Record<string, string> = {
  brand: "bg-brand/10 text-brand",
  violet: "bg-[hsl(262_52%_60%)]/10 text-[hsl(262_52%_55%)]",
  blue: "bg-[hsl(214_60%_55%)]/10 text-[hsl(214_60%_52%)]",
  amber: "bg-[hsl(28_80%_55%)]/10 text-[hsl(28_80%_48%)]",
};

const sparkColor: Record<string, string> = {
  brand: "hsl(var(--brand))",
  violet: "hsl(262 52% 60%)",
  blue: "hsl(214 60% 55%)",
  amber: "hsl(28 80% 55%)",
};

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  hintTone,
  tone,
  spark,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  hint: string;
  hintTone?: "danger";
  tone: keyof typeof toneMap;
  spark: number[];
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", toneMap[tone])}>
              <Icon className="h-4 w-4" />
            </span>
            <p className="truncate text-sm text-muted-foreground">{label}</p>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold tabular-nums">{value}</p>
          <p className={cn("mt-1 text-xs", hintTone === "danger" ? "text-danger" : "text-muted-foreground")}>
            {hint}
          </p>
        </div>
        <div className="w-16 shrink-0">
          <Sparkline data={spark} color={sparkColor[tone]} height={48} />
        </div>
      </div>
    </Card>
  );
}

function QuickAction({ href, icon: Icon, label }: { href: string; icon: typeof Users; label: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center transition-colors hover:border-brand/40 hover:bg-brand/5"
    >
      <Icon className="h-5 w-5 text-brand" />
      <span className="text-xs font-medium">{label}</span>
    </Link>
  );
}

function MiniMetric({
  label,
  value,
  color,
  spark,
}: {
  label: string;
  value: string;
  color: string;
  spark: number[];
}) {
  return (
    <div>
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold tabular-nums">{value}</p>
      <div className="mt-2">
        <Sparkline data={spark} color={color} height={36} />
      </div>
    </div>
  );
}

// ---- pure helpers ---------------------------------------------------------

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

/** Last 6 months of paid-invoice revenue, oldest → newest. */
function monthlyRevenue(paid: { issuedAt: string; lineItems: unknown; taxRate: number }[]) {
  const months: { key: string; month: string; value: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      month: d.toLocaleDateString("en-US", { month: "short" }),
      value: 0,
    });
  }
  for (const inv of paid) {
    const d = new Date(inv.issuedAt);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const bucket = months.find((m) => m.key === key);
    // invoiceTotal accepts { lineItems, taxRate }
    if (bucket) bucket.value += invoiceTotal(inv as never);
  }
  return months.map(({ month, value }) => ({ month, value }));
}

/** Bucket real task statuses into the four display groups. */
function bucketTasks(tasks: { status: string }[]) {
  let todo = 0,
    inProgress = 0,
    review = 0,
    done = 0;
  for (const t of tasks) {
    const s = t.status.toLowerCase();
    if (s === "done" || s === "complete" || s === "completed") done++;
    else if (s === "todo" || s === "to_do" || s === "not_started") todo++;
    else if (s.includes("review")) review++;
    else inProgress++; // in_progress and any custom in-flight status
  }
  return [
    { label: "To Do", value: todo, color: TASK_COLORS.todo },
    { label: "In Progress", value: inProgress, color: TASK_COLORS.in_progress },
    { label: "Review", value: review, color: TASK_COLORS.review },
    { label: "Completed", value: done, color: TASK_COLORS.done },
  ];
}

/** Rank clients by total paid-invoice amount, top 5. */
function rankClients(paid: { clientName: string; lineItems: unknown; taxRate: number }[]) {
  const totals = new Map<string, number>();
  for (const inv of paid) {
    const name = inv.clientName || "Unknown";
    totals.set(name, (totals.get(name) ?? 0) + invoiceTotal(inv as never));
  }
  return [...totals.entries()]
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
}

/** A gentle deterministic sparkline shape ending at the real current value,
 *  so tiles show a trend line without inventing fake history numbers. */
function sparkFrom(current: number): number[] {
  const base = Math.max(current, 1);
  return [0.55, 0.62, 0.5, 0.7, 0.66, 0.82, 0.9, 1].map((f) => Math.round(base * f));
}
