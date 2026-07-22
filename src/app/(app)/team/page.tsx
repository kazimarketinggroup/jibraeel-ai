"use client";

import { useMemo, useState } from "react";
import { MoreHorizontal, Send, ShieldCheck, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { InviteMemberDialog } from "@/components/team/invite-member-dialog";
import { MemberStatusBadge } from "@/components/shared/status-badge";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { RequireRole } from "@/components/shared/require-role";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  usePendingInvites,
  useRemoveMember,
  useResendInvite,
  useTeam,
  useUpdateMember,
} from "@/hooks/use-team";
import { useRole } from "@/hooks/use-role";
import type { TeamMember } from "@/lib/types";
import { dateLabel } from "@/lib/format";

const roleBadge = { owner: "Owner", admin: "Admin", employee: "Employee" } as const;

export default function TeamPage() {
  const { isAdmin } = useRole();
  const { data: members, isLoading } = useTeam();
  const { data: invites } = usePendingInvites();

  // Pending invites sit alongside real members so the owner can see who
  // still hasn't accepted.
  const team = useMemo(
    () => [...(members ?? []), ...(invites ?? [])],
    [members, invites]
  );
  const updateMember = useUpdateMember();
  const removeMember = useRemoveMember();
  const resendInvite = useResendInvite();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null);

  const counts = useMemo(() => {
    return {
      owners: team?.filter((m) => m.orgRole === "owner").length ?? 0,
      admins: team?.filter((m) => m.orgRole === "admin").length ?? 0,
      employees: team?.filter((m) => m.orgRole === "employee").length ?? 0,
    };
  }, [team]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        subtitle={isAdmin ? "Manage members, roles, and access." : "Your team directory."}
        action={
          <RequireRole allow={["admin"]}>
            <Button onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" /> Invite member
            </Button>
          </RequireRole>
        }
      />

      {!isAdmin && <RoleLockedBanner message="Read-only directory — only admins can invite or manage members." />}

      {/* summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Owners" value={counts.owners} />
        <StatCard label="Admins" value={counts.admins} />
        <StatCard label="Employees" value={counts.employees} />
      </div>

      {isLoading ? (
        <Skeleton className="h-80" />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {team?.map((m) => (
                  <tr key={m.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <MemberAvatar member={{ name: m.name }} size="sm" />
                        <div>
                          <p className="font-medium">{m.name}</p>
                          <p className="text-xs text-muted-foreground">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={m.orgRole === "employee" ? "muted" : "outline"} className="gap-1">
                        {m.orgRole !== "employee" && <ShieldCheck className="h-3 w-3" />}
                        {roleBadge[m.orgRole]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <MemberStatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{dateLabel(m.joinedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <RequireRole allow={["admin"]}>
                        {/* Pending invites can be re-sent; they have no
                            profile to suspend or promote yet. */}
                        {m.status === "pending" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={resendInvite.isPending}
                            onClick={() =>
                              resendInvite.mutate(m.id, {
                                onSuccess: () => toast.success(`Invitation re-sent to ${m.email}`),
                                onError: (err) =>
                                  toast.error(
                                    err instanceof Error ? err.message : "Could not resend"
                                  ),
                              })
                            }
                          >
                            <Send className="h-3.5 w-3.5" /> Resend
                          </Button>
                        ) : m.orgRole !== "owner" ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" aria-label="Member actions">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() =>
                                  updateMember.mutate(
                                    {
                                      id: m.id,
                                      patch: { status: m.status === "suspended" ? "active" : "suspended" },
                                    },
                                    { onSuccess: () => toast.success("Member updated") }
                                  )
                                }
                              >
                                {m.status === "suspended" ? "Reactivate" : "Suspend"}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  updateMember.mutate(
                                    {
                                      id: m.id,
                                      patch: { orgRole: m.orgRole === "admin" ? "employee" : "admin" },
                                    },
                                    { onSuccess: () => toast.success("Role changed") }
                                  )
                                }
                              >
                                Make {m.orgRole === "admin" ? "employee" : "admin"}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onClick={() => setRemoveTarget(m)}>
                                Remove
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </RequireRole>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <InviteMemberDialog open={inviteOpen} onOpenChange={setInviteOpen} />
      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(v) => !v && setRemoveTarget(null)}
        title="Remove member?"
        description={`${removeTarget?.name} will lose access to this workspace.`}
        confirmLabel="Remove member"
        onConfirm={() =>
          removeTarget &&
          removeMember.mutate(removeTarget.id, { onSuccess: () => toast.success("Member removed") })
        }
      />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary">
        <Users className="h-5 w-5 text-muted-foreground" />
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </Card>
  );
}
