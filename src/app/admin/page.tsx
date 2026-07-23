"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CircleAlert,
  DollarSign,
  TrendingUp,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrganizations, usePlatformStats } from "@/hooks/use-platform";
import { formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";
import { subscriptionBadge } from "./_components/subscription-badge";

export default function AdminOverviewPage() {
  const { data: stats, isLoading } = usePlatformStats();
  const { data: orgs } = useAdminOrganizations();

  const recent = (orgs ?? []).slice(0, 6);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Platform overview"
        subtitle="Every organization on Jibraeel.ai, and what they're paying."
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Building2}
            label="Organizations"
            value={String(stats?.total_orgs ?? 0)}
            sub={`${stats?.active_orgs ?? 0} active`}
          />
          <StatCard
            icon={Users}
            label="Total users"
            value={String(stats?.total_users ?? 0)}
            sub="Across all accounts"
          />
          <StatCard
            icon={TrendingUp}
            label="Paying customers"
            value={String(stats?.paying ?? 0)}
            sub={`${stats?.trialing ?? 0} on trial`}
          />
          <StatCard
            icon={DollarSign}
            label="Revenue this month"
            value={formatCurrency(Number(stats?.revenue_this_month ?? 0))}
            sub={`${formatCurrency(Number(stats?.lifetime_revenue ?? 0))} lifetime`}
          />
        </div>
      )}

      {!!stats?.past_due && stats.past_due > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-4">
          <CircleAlert className="h-5 w-5 shrink-0 text-danger" />
          <div className="flex-1">
            <p className="text-sm font-medium">
              {stats.past_due} account{stats.past_due === 1 ? "" : "s"} past due
            </p>
            <p className="text-sm text-muted-foreground">
              Payment failed — these may need chasing.
            </p>
          </div>
          <Button size="sm" variant="outline" asChild>
            <Link href="/admin/organizations">Review</Link>
          </Button>
        </div>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Newest organizations</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              The most recent sign-ups.
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin/organizations">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No organizations yet. They&apos;ll appear here as people sign up.
            </p>
          ) : (
            <div className="space-y-2">
              {recent.map((org) => (
                <Link
                  key={org.id}
                  href={`/admin/organizations`}
                  className="flex items-center gap-3 rounded-xl border p-3 transition-colors hover:bg-accent/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-xs font-semibold">
                    {org.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{org.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {org.owner_email ?? "No owner yet"} · {org.member_count} member
                      {org.member_count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <Badge variant="outline">{org.plan_name ?? "—"}</Badge>
                  {subscriptionBadge(org.subscription_status)}
                  <span className="hidden text-xs text-muted-foreground sm:block">
                    {dateLabel(org.created_at)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Building2;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className="mt-2 font-display text-3xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
    </Card>
  );
}
