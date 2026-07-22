"use client";

import { Building2, Mail, Pencil, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DealStageBadge } from "@/components/shared/status-badge";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { PriorityBadge, TaskStatusBadge } from "@/components/shared/status-badge";
import { ActivityFeed } from "@/components/shared/activity-feed";
import { RequireRole } from "@/components/shared/require-role";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { Deal } from "@/lib/types";
import { memberName } from "@/lib/lookups";
import { useTasks } from "@/hooks/use-tasks";
import { useDeleteDeal } from "@/hooks/use-deals";
import { formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";

export function DealDetailSheet({
  deal,
  open,
  onOpenChange,
  onEdit,
}: {
  deal: Deal | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onEdit: (deal: Deal) => void;
}) {
  const { data: tasks } = useTasks();
  const del = useDeleteDeal();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!deal) return null;
  const dealTasks = tasks?.filter((t) => t.dealId === deal.id) ?? [];

  const activities = [
    { id: "1", type: "deal_created" as const, actorName: memberName(deal.ownerId), message: `created this deal`, createdAt: deal.createdAt },
    { id: "2", type: "deal_moved" as const, actorName: memberName(deal.ownerId), message: `moved it to ${deal.stage}`, createdAt: deal.stageEnteredAt },
  ];

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="overflow-y-auto p-0">
          <SheetHeader className="border-b p-6">
            <div className="flex items-center gap-2">
              <DealStageBadge stage={deal.stage} />
            </div>
            <SheetTitle className="text-xl">{deal.title}</SheetTitle>
            <p className="text-sm text-muted-foreground">{deal.company}</p>
            <div className="mt-2 text-3xl font-bold tabular-nums">{formatCurrency(deal.value)}</div>

            <RequireRole allow={["admin"]}>
              <div className="mt-4 flex gap-2">
                <Button size="sm" onClick={() => onEdit(deal)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </RequireRole>
          </SheetHeader>

          <Tabs defaultValue="overview" className="p-6">
            <TabsList className="w-full">
              <TabsTrigger value="overview" className="flex-1">
                Overview
              </TabsTrigger>
              <TabsTrigger value="tasks" className="flex-1">
                Tasks {dealTasks.length > 0 && `(${dealTasks.length})`}
              </TabsTrigger>
              <TabsTrigger value="activity" className="flex-1">
                Activity
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <DetailRow icon={User} label="Owner" value={memberName(deal.ownerId)} />
              {deal.contactName && (
                <DetailRow icon={User} label="Contact" value={deal.contactName} />
              )}
              {deal.contactEmail && (
                <DetailRow icon={Mail} label="Email" value={deal.contactEmail} />
              )}
              <DetailRow icon={Building2} label="Company" value={deal.company} />
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Created</span>
                <span>{dateLabel(deal.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">In current stage since</span>
                <span>{dateLabel(deal.stageEnteredAt)}</span>
              </div>
              {deal.probability !== undefined && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Win probability</span>
                  <span className="font-medium tabular-nums">{deal.probability}%</span>
                </div>
              )}
              {deal.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="mb-1 text-xs font-medium text-muted-foreground">Notes</p>
                    <p className="text-sm">{deal.notes}</p>
                  </div>
                </>
              )}
            </TabsContent>

            <TabsContent value="tasks" className="space-y-2">
              {dealTasks.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No tasks linked to this deal.
                </p>
              )}
              {dealTasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-xl border p-3">
                  <div>
                    <p className="text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{memberName(t.assigneeIds[0])}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={t.priority} />
                    <TaskStatusBadge status={t.status} />
                  </div>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="activity">
              <ActivityFeed activities={activities} />
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete deal?"
        description={`"${deal.title}" will be permanently removed from your pipeline.`}
        confirmLabel="Delete deal"
        onConfirm={() =>
          del.mutate(deal.id, {
            onSuccess: () => {
              toast.success("Deal deleted");
              onOpenChange(false);
            },
          })
        }
      />
    </>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User;
  label: string;
  value: string;
}) {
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
