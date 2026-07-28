"use client";

import { Check, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { RequireRole } from "@/components/shared/require-role";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTeam, useUpdateMember } from "@/hooks/use-team";
import { useRole } from "@/hooks/use-role";
import type { OrgRole } from "@/lib/types";

// What each role can do — shown so the choice is meaningful, not just a label.
const ROLE_INFO: { role: OrgRole; blurb: string; can: string[] }[] = [
  {
    role: "owner",
    blurb: "Full control of the workspace and billing.",
    can: ["Everything an admin can", "Manage billing & plan", "Delete the workspace"],
  },
  {
    role: "admin",
    blurb: "Runs the day-to-day: sales, clients, invoicing and the team.",
    can: ["Deals, clients & invoices", "Manage projects & tasks", "Invite & manage members"],
  },
  {
    role: "employee",
    blurb: "Focused on their own work — projects, tasks and the team directory.",
    can: ["Projects & tasks assigned to them", "See the team directory", "No access to sales or billing"],
  },
];

export default function RolesPage() {
  const { isAdmin } = useRole();
  const { data: members, isLoading } = useTeam();
  const update = useUpdateMember();

  // Only real members (not pending invites) can have their role changed.
  const active = (members ?? []).filter((m) => m.status !== "pending");

  return (
    <div className="space-y-6">
      <PageHeader title="Roles" subtitle="What each person can do, and who holds which role." />

      {!isAdmin && (
        <RoleLockedBanner message="Read-only — only admins can change roles." />
      )}

      {/* What each role means */}
      <div className="grid gap-4 lg:grid-cols-3">
        {ROLE_INFO.map((r) => (
          <Card key={r.role}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 capitalize">
                <ShieldCheck className="h-4 w-4 text-brand" /> {r.role}
              </CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">{r.blurb}</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1.5">
                {r.can.map((c) => (
                  <li key={c} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                    {c}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Assignments */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Member roles</CardTitle>
        </CardHeader>
        {isLoading ? (
          <CardContent>
            <Skeleton className="h-48" />
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Current role</th>
                  <th className="px-4 py-3 font-medium">Change</th>
                </tr>
              </thead>
              <tbody>
                {active.map((m) => (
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
                      <Badge variant="outline" className="capitalize">
                        {m.orgRole}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {/* Owners can't be reassigned here; admins manage admin↔employee. */}
                      {m.orgRole === "owner" ? (
                        <span className="text-xs text-muted-foreground">Workspace owner</span>
                      ) : (
                        <RequireRole
                          allow={["admin"]}
                          fallback={<span className="text-xs capitalize text-muted-foreground">{m.orgRole}</span>}
                        >
                          <Select
                            value={m.orgRole}
                            onValueChange={(v) =>
                              update.mutate(
                                { id: m.id, patch: { orgRole: v as OrgRole } },
                                { onSuccess: () => toast.success(`${m.name} is now ${v}`) }
                              )
                            }
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="employee">Employee</SelectItem>
                            </SelectContent>
                          </Select>
                        </RequireRole>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
