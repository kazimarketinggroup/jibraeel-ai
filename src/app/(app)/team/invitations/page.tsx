"use client";

import { Mail, Send, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { RequireRole } from "@/components/shared/require-role";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePendingInvites, useResendInvite } from "@/hooks/use-team";
import { useRole } from "@/hooks/use-role";
import { dateLabel } from "@/lib/format";

export default function InvitationsPage() {
  const { isAdmin } = useRole();
  const { data: invites, isLoading } = usePendingInvites();
  const resend = useResendInvite();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invitations"
        subtitle="People who've been invited but haven't joined yet."
      />

      {!isAdmin && (
        <RoleLockedBanner message="Read-only — only admins can invite members or resend invitations." />
      )}

      {isLoading ? (
        <Skeleton className="h-72" />
      ) : !invites || invites.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={UserPlus}
              title="No pending invitations"
              description="Everyone you've invited has joined. Invite more from the Members page."
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Invitee</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Invited</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {invites.map((m) => (
                  <tr key={m.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <MemberAvatar member={{ name: m.name || m.email }} size="sm" />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-medium">
                            <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                            {m.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="capitalize">
                        {m.orgRole}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="muted">Pending</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{dateLabel(m.joinedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <RequireRole allow={["admin"]}>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={resend.isPending}
                          onClick={() =>
                            resend.mutate(m.id, {
                              onSuccess: () => toast.success(`Invitation re-sent to ${m.email}`),
                              onError: (err) =>
                                toast.error(err instanceof Error ? err.message : "Could not resend"),
                            })
                          }
                        >
                          <Send className="h-3.5 w-3.5" /> Resend
                        </Button>
                      </RequireRole>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
