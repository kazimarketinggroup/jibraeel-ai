"use client";

import { CreditCard } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { useAdminOrganizations, useBillingHistory, usePlans } from "@/hooks/use-platform";
import { formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";

export default function AdminPlansPage() {
  const { data: plans, isLoading } = usePlans();
  const { data: orgs } = useAdminOrganizations();
  const { data: billing } = useBillingHistory();

  /** How many customers sit on each plan. */
  function subscriberCount(planId: string) {
    return (orgs ?? []).filter((o) => o.plan_id === planId).length;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Plans & billing"
        subtitle="What you sell, and what customers have paid."
      />

      {isLoading ? (
        <div className="grid gap-5 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {(plans ?? []).map((plan) => (
            <Card key={plan.id} className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-lg font-semibold">{plan.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                </div>
                {!plan.is_active && <Badge variant="muted">Hidden</Badge>}
              </div>

              <div className="mt-5 flex items-end gap-1">
                <span className="font-display text-3xl font-semibold tabular-nums">
                  {formatCurrency(Number(plan.price_monthly))}
                </span>
                <span className="mb-1 text-sm text-muted-foreground">/seat/mo</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatCurrency(Number(plan.price_yearly))}/seat/mo billed yearly
              </p>

              <div className="mt-5 flex items-center justify-between border-t pt-4 text-sm">
                <span className="text-muted-foreground">Seat limit</span>
                <span className="font-medium tabular-nums">
                  {plan.seat_limit ?? "Unlimited"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subscribers</span>
                <span className="font-medium tabular-nums">
                  {subscriberCount(plan.id)}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Payment history</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            What organizations have paid for Jibraeel.ai.
          </p>
        </CardHeader>
        <CardContent>
          {!billing?.length ? (
            <EmptyState
              icon={CreditCard}
              title="No payments recorded yet"
              description="Once Stripe is connected, successful charges will be written here automatically."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {billing.map((b) => (
                    <tr key={b.id} className="border-b last:border-0">
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {b.paid_at ? dateLabel(b.paid_at) : "—"}
                      </td>
                      <td className="px-3 py-2.5">{b.description ?? "Subscription"}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant={b.status === "paid" ? "success" : "warning"}>
                          {b.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums">
                        {formatCurrency(Number(b.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
