"use client";

import { useMemo, useState } from "react";
import { Ban, Building2, CheckCircle2, MoreHorizontal, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useAdminOrganizations,
  usePlans,
  useSetOrgStatus,
  useUpdateSubscription,
} from "@/hooks/use-platform";
import type { DbAdminOrganization } from "@/lib/supabase/types";
import { formatCurrency, cn } from "@/lib/utils";
import { dateLabel } from "@/lib/format";
import { subscriptionBadge } from "../_components/subscription-badge";

export default function AdminOrganizationsPage() {
  const { data: orgs, isLoading, isFetching, refetch } = useAdminOrganizations();
  const { data: plans } = usePlans();
  const setStatus = useSetOrgStatus();
  const updateSub = useUpdateSubscription();

  const [query, setQuery] = useState("");
  const [suspendTarget, setSuspendTarget] = useState<DbAdminOrganization | null>(null);

  const filtered = useMemo(() => {
    const list = orgs ?? [];
    if (!query) return list;
    const q = query.toLowerCase();
    return list.filter(
      (o) =>
        o.name.toLowerCase().includes(q) ||
        (o.owner_email ?? "").toLowerCase().includes(q)
    );
  }, [orgs, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizations"
        subtitle="Every account on the platform, with their plan and seat usage."
        action={
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Fetch the latest seat counts and subscription states"
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by company or owner email..."
          className="h-11 w-full rounded-full border border-input bg-secondary/50 pl-10 pr-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={query ? "No matches" : "No organizations yet"}
          description={
            query
              ? "Try a different search."
              : "Accounts appear here as customers sign up."
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/40">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3">Revenue</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((org) => {
                  const seatLimit = org.seat_limit;
                  const overLimit =
                    seatLimit !== null && org.member_count > seatLimit;
                  return (
                    <tr key={org.id} className="border-t">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-xs font-semibold">
                            {org.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{org.name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {org.owner_email ?? "No owner"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">{org.plan_name ?? "—"}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {subscriptionBadge(org.subscription_status)}
                          {org.status === "suspended" && (
                            <Badge variant="danger">Suspended</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "tabular-nums",
                            overLimit && "font-medium text-danger"
                          )}
                        >
                          {org.member_count}
                          {seatLimit !== null ? ` / ${seatLimit}` : " / ∞"}
                        </span>
                        {/* Pending invites count toward the limit, so show
                            the split rather than an unexplained total. */}
                        {org.pending_invites > 0 && (
                          <span className="block text-xs text-muted-foreground">
                            {org.active_members} active + {org.pending_invites} pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatCurrency(Number(org.lifetime_value ?? 0))}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {dateLabel(org.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent"
                              aria-label={`Actions for ${org.name}`}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuLabel>Change plan</DropdownMenuLabel>
                            {(plans ?? []).map((p) => (
                              <DropdownMenuItem
                                key={p.id}
                                onClick={() =>
                                  updateSub.mutate(
                                    { orgId: org.id, patch: { plan_id: p.id } },
                                    { onSuccess: () => toast.success(`Moved to ${p.name}`) }
                                  )
                                }
                              >
                                {p.name}
                                {org.plan_id === p.id && " ✓"}
                              </DropdownMenuItem>
                            ))}

                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Subscription</DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() =>
                                updateSub.mutate(
                                  { orgId: org.id, patch: { status: "active" } },
                                  { onSuccess: () => toast.success("Marked active") }
                                )
                              }
                            >
                              Mark active
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                updateSub.mutate(
                                  { orgId: org.id, patch: { status: "past_due" } },
                                  { onSuccess: () => toast.success("Marked past due") }
                                )
                              }
                            >
                              Mark past due
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />
                            {org.status === "suspended" ? (
                              <DropdownMenuItem
                                onClick={() =>
                                  setStatus.mutate(
                                    { orgId: org.id, status: "active" },
                                    { onSuccess: () => toast.success("Account reactivated") }
                                  )
                                }
                              >
                                <CheckCircle2 className="h-4 w-4" /> Reactivate
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setSuspendTarget(org)}
                              >
                                <Ban className="h-4 w-4" /> Suspend account
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={!!suspendTarget}
        onOpenChange={(v) => !v && setSuspendTarget(null)}
        title="Suspend this account?"
        description={`Everyone at ${suspendTarget?.name} will lose access until you reactivate it. Their data is kept.`}
        confirmLabel="Suspend account"
        onConfirm={() =>
          suspendTarget &&
          setStatus.mutate(
            { orgId: suspendTarget.id, status: "suspended" },
            { onSuccess: () => toast.success("Account suspended") }
          )
        }
      />
    </div>
  );
}
