"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { AssigneePicker } from "@/components/tasks/assignee-picker";
import type { Project, Task } from "@/lib/types";
import { memberById } from "@/lib/lookups";
import { useCreateTask, useUpdateTask } from "@/hooks/use-tasks";
import { useRole } from "@/hooks/use-role";
import { canReassignTask } from "@/lib/permissions";

const schema = z.object({
  title: z.string().min(2, "Required"),
  description: z.string().optional(),
  // Any status id — workspaces can define custom ones beyond the built-ins.
  status: z.string().min(1),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assigneeIds: z.array(z.string()).min(1, "Pick at least one assignee"),
  dueDate: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

/**
 * Create or edit a task inside a project. Assignees are limited to the
 * project's members, so work can't be handed to someone not on the project.
 */
export function ProjectTaskDialog({
  project,
  task,
  open,
  onOpenChange,
}: {
  project: Project;
  task?: Task;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { currentUser, role } = useRole();
  const actor = { id: currentUser.id, role };
  const create = useCreateTask();
  const update = useUpdateTask();
  const editing = !!task;
  const canReassign = canReassignTask(actor);

  const projectMembers = project.members
    .map((m) => memberById(m.memberId))
    .filter((m): m is NonNullable<typeof m> => !!m);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      status: "todo",
      priority: "medium",
      assigneeIds: [projectMembers[0]?.id ?? currentUser.id],
    },
  });

  useEffect(() => {
    if (!open) return;
    reset(
      task
        ? {
            title: task.title,
            description: task.description ?? "",
            status: task.status,
            priority: task.priority,
            assigneeIds: task.assigneeIds,
            dueDate: task.dueDate?.slice(0, 10),
          }
        : {
            title: "",
            description: "",
            status: "todo",
            priority: "medium",
            assigneeIds: [projectMembers[0]?.id ?? currentUser.id],
            dueDate: undefined,
          }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task, reset]);

  function onSubmit(values: FormValues) {
    const payload = {
      ...values,
      dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : undefined,
      projectId: project.id,
    };

    if (editing && task) {
      // Employees can't reassign — keep the original assignee.
      const patch = canReassign ? payload : { ...payload, assigneeIds: task.assigneeIds };
      update.mutate(
        { id: task.id, patch },
        {
          onSuccess: () => {
            toast.success("Task updated");
            onOpenChange(false);
          },
        }
      );
    } else {
      create.mutate(
        { ...payload, assignedById: currentUser.id },
        {
          onSuccess: () => {
            toast.success("Task assigned");
            onOpenChange(false);
          },
        }
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit task" : "Assign a task"}</DialogTitle>
          <DialogDescription>
            {editing
              ? `Update this task in ${project.name}.`
              : `Create a task in ${project.name} and assign it to a project member.`}
          </DialogDescription>
        </DialogHeader>

        {editing && !canReassign && (
          <RoleLockedBanner message="You can update this task, but only an admin can reassign it." />
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pt-title">Title</Label>
            <Input id="pt-title" {...register("title")} placeholder="e.g. Build the reporting view" />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-desc">
              Description <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea id="pt-desc" {...register("description")} placeholder="What needs to happen?" />
          </div>

          <div className="space-y-1.5">
            <Label>Assign to</Label>
            <Controller
              control={control}
              name="assigneeIds"
              render={({ field }) => (
                <div className="flex min-h-10 items-center rounded-xl border border-input px-3 py-2">
                  <AssigneePicker
                    value={field.value}
                    onChange={field.onChange}
                    disabled={editing && !canReassign}
                    title="Only an admin can reassign this task"
                    candidateIds={projectMembers.map((m) => m.id)}
                  />
                </div>
              )}
            />
            <p className="text-xs text-muted-foreground">
              Assign one or more project members.
            </p>
            {projectMembers.length === 0 && (
              <p className="text-xs text-destructive">
                Add members to this project before assigning tasks.
              </p>
            )}
            {errors.assigneeIds && (
              <p className="text-xs text-destructive">{errors.assigneeIds.message}</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todo">To Do</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="done">Done</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pt-due">Due date</Label>
              <Input id="pt-due" type="date" {...register("dueDate")} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={create.isPending || update.isPending || projectMembers.length === 0}
            >
              {editing ? "Save changes" : "Assign task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
