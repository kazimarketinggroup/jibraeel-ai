"use client";

import { useMemo } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DonutChart, PipelineAreaChart } from "@/components/shared/animated-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDeals } from "@/hooks/use-deals";
import { useInvoices } from "@/hooks/use-invoices";
import { useProjects } from "@/hooks/use-projects";
import { DEAL_STAGES, invoiceTotal } from "@/lib/types";
import { formatCompact, formatCurrency } from "@/lib/utils";

const STAGE_COLORS = [
  "hsl(152 45% 55%)",
  "hsl(214 60% 62%)",
  "hsl(28 80% 60%)",
  "hsl(262 52% 68%)",
  "hsl(152 48% 42%)",
  "hsl(0 60% 62%)",
];

export default function AnalyticsPage() {
  const { data: deals } = useDeals();
  const { data: invoices } = useInvoices();
  const { data: projects } = useProjects();

  const paid = useMemo(() => (invoices ?? []).filter((i) => i.status === "paid"), [invoices]);

  // Revenue over the last 6 months (real paid invoices).
  const revenue = useMemo(() => {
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
      const b = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.value += invoiceTotal(inv);
    }
    return months.map(({ month, value }) => ({ month, value }));
  }, [paid]);

  // Deals by stage (real).
  const dealsByStage = useMemo(
    () =>
      DEAL_STAGES.map((s, i) => ({
        label: s.label,
        value: (deals ?? []).filter((d) => d.stage === s.id).length,
        color: STAGE_COLORS[i % STAGE_COLORS.length],
      })).filter((s) => s.value > 0),
    [deals]
  );
  const totalDeals = deals?.length ?? 0;

  // Projects by status (real).
  const projectsByStatus = useMemo(() => {
    const statuses = ["planning", "active", "on_hold", "completed"] as const;
    const labels: Record<string, string> = {
      planning: "Planning",
      active: "Active",
      on_hold: "On Hold",
      completed: "Completed",
    };
    return statuses
      .map((s, i) => ({
        label: labels[s],
        value: (projects ?? []).filter((p) => p.status === s).length,
        color: STAGE_COLORS[i % STAGE_COLORS.length],
      }))
      .filter((s) => s.value > 0);
  }, [projects]);
  const totalProjects = projects?.length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle="Trends across your pipeline, revenue and team output." />

      <Card>
        <CardHeader>
          <CardTitle>Revenue over time</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">Paid invoices, last 6 months.</p>
        </CardHeader>
        <CardContent>
          {revenue.some((r) => r.value > 0) ? (
            <PipelineAreaChart
              data={revenue}
              xKey="month"
              yKey="value"
              height={280}
              valueFormatter={(v) => "$" + formatCompact(v)}
            />
          ) : (
            <p className="py-16 text-center text-sm text-muted-foreground">
              No paid invoices yet — {formatCurrency(0)} so far.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Deals by stage</CardTitle>
          </CardHeader>
          <CardContent>
            {dealsByStage.length ? (
              <div className="flex items-center gap-6">
                <div className="w-40 shrink-0">
                  <DonutChart data={dealsByStage} centerValue={totalDeals} centerLabel="Deals" />
                </div>
                <ul className="flex-1 space-y-2.5">
                  {dealsByStage.map((s) => (
                    <li key={s.label} className="flex items-center gap-2 text-sm">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                      <span className="flex-1 text-muted-foreground">{s.label}</span>
                      <span className="font-medium tabular-nums">{s.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">No deals yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Projects by status</CardTitle>
          </CardHeader>
          <CardContent>
            {projectsByStatus.length ? (
              <div className="flex items-center gap-6">
                <div className="w-40 shrink-0">
                  <DonutChart
                    data={projectsByStatus}
                    centerValue={totalProjects}
                    centerLabel="Projects"
                  />
                </div>
                <ul className="flex-1 space-y-2.5">
                  {projectsByStatus.map((s) => (
                    <li key={s.label} className="flex items-center gap-2 text-sm">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                      <span className="flex-1 text-muted-foreground">{s.label}</span>
                      <span className="font-medium tabular-nums">{s.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">No projects yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
