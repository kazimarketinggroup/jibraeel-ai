"use client";

import { CalendarDays, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  PriorityBadge,
  TaskStatusBadge,
} from "@/components/shared/status-badge";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { CommentThread } from "@/components/shared/comment-thread";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import type { Task } from "@/lib/types";
import { memberName } from "@/lib/lookups";
import { useRole } from "@/hooks/use-role";
import { useDeleteTask } from "@/hooks/use-tasks";
import { dateLabel, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TaskDetailDialog({
  task,
  open,
  onOpenChange,
  onEdit,
}: {
  task: Task | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onEdit: (task: Task) => void;
}) {
  const { isAdmin, isEmployee, currentUser } = useRole();
  const del = useDeleteTask();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!task) return null;

  const isAssignee = task.assigneeIds.includes(currentUser.id);
  // Employee can edit only their own; tasks assigned to others are view-only.
  const canEdit = isAdmin || (isEmployee && isAssignee);
  // Delete affordance is hidden entirely for employees.
  const canDelete = isAdmin;
  const lockedForEmployee = isEmployee && !isAssignee;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <TaskStatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              {task.dealId && <Badge variant="outline">Deal</Badge>}
              {task.projectId && <Badge variant="outline">Project</Badge>}
            </div>
            <DialogTitle className="text-xl">{task.title}</DialogTitle>
          </DialogHeader>

          {lockedForEmployee && (
            <RoleLockedBanner
              message={`Assigned to you by ${memberName(task.assignedById)} — view only. You can still comment.`}
            />
          )}

          {task.description && (
            <p className="text-sm text-foreground/90">{task.description}</p>
          )}

          <div className="grid grid-cols-2 gap-4 rounded-xl border bg-secondary/30 p-4">
            <div className="flex items-center gap-2.5">
              <MemberAvatar member={{ name: memberName(task.assigneeIds[0]) }} size="sm" />
              <div>
                <p className="text-xs text-muted-foreground">Assignee</p>
                <p className="text-sm font-medium">{memberName(task.assigneeIds[0])}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Due date</p>
                <p
                  className={cn(
                    "text-sm font-medium",
                    isOverdue(task.dueDate) && task.status !== "done" && "text-danger"
                  )}
                >
                  {task.dueDate ? dateLabel(task.dueDate) : "No due date"}
                </p>
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => onEdit(task)}>
                <Pencil className="h-3.5 w-3.5" /> Edit task
              </Button>
              {canDelete && (
                <Button size="sm" variant="outline" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              )}
            </div>
          )}

          <Separator />

          <div>
            <p className="mb-3 text-sm font-medium">Comments</p>
            <CommentThread taskId={task.id} />
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete task?"
        description={`"${task.title}" will be permanently deleted.`}
        confirmLabel="Delete task"
        onConfirm={() =>
          del.mutate(task.id, {
            onSuccess: () => {
              toast.success("Task deleted");
              onOpenChange(false);
            },
          })
        }
      />
    </>
  );
}
