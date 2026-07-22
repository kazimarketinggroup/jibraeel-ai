"use client";

import { CalendarDays, CheckCircle2, Circle, CircleDot } from "lucide-react";
import { PriorityBadge } from "@/components/shared/status-badge";
import { LockedChip } from "@/components/shared/role-locked-banner";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { Badge } from "@/components/ui/badge";
import type { Task } from "@/lib/types";
import { memberName } from "@/lib/lookups";
import { dateLabel, isOverdue } from "@/lib/format";
import { useRole } from "@/hooks/use-role";
import { useUpdateTaskStatus } from "@/hooks/use-tasks";
import { cn } from "@/lib/utils";

export function TaskCard({ task, onOpen }: { task: Task; onOpen: () => void }) {
  const { isAdmin, isEmployee, currentUser } = useRole();
  const updateStatus = useUpdateTaskStatus();
  const isAssignee = task.assigneeIds.includes(currentUser.id);
  const canToggle = isAdmin || (isEmployee && isAssignee);
  const lockedForEmployee = isEmployee && !isAssignee;

  const StatusIcon =
    task.status === "done" ? CheckCircle2 : task.status === "in_progress" ? CircleDot : Circle;

  function cycleStatus(e: React.MouseEvent) {
    e.stopPropagation();
    if (!canToggle) return;
    const next =
      task.status === "todo" ? "in_progress" : task.status === "in_progress" ? "done" : "todo";
    updateStatus.mutate({ id: task.id, status: next });
  }

  return (
    <div
      onClick={onOpen}
      className="group flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-3.5 transition-shadow hover:shadow-soft"
    >
      <button
        onClick={cycleStatus}
        disabled={!canToggle}
        aria-label="Toggle status"
        className={cn(
          "mt-0.5 shrink-0 rounded-full transition-colors",
          task.status === "done" ? "text-success" : "text-muted-foreground",
          canToggle ? "hover:text-foreground" : "cursor-not-allowed opacity-60"
        )}
      >
        <StatusIcon className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              "text-sm font-medium leading-snug",
              task.status === "done" && "text-muted-foreground line-through"
            )}
          >
            {task.title}
          </p>
        </div>
        {task.description && (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{task.description}</p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <PriorityBadge priority={task.priority} />
          {task.dueDate && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-xs text-muted-foreground",
                isOverdue(task.dueDate) && task.status !== "done" && "font-medium text-danger"
              )}
            >
              <CalendarDays className="h-3 w-3" />
              {dateLabel(task.dueDate)}
            </span>
          )}
          {task.dealId && <Badge variant="muted" className="text-[10px]">Deal</Badge>}
          {task.projectId && <Badge variant="muted" className="text-[10px]">Project</Badge>}
          {lockedForEmployee && <LockedChip label="View only" />}
        </div>
      </div>

      <MemberAvatar member={{ name: memberName(task.assigneeIds[0]) }} size="sm" />
    </div>
  );
}
