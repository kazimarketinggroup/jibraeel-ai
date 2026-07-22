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
import { AssigneePicker } from "./assignee-picker";
import { ClientPicker } from "./client-picker";
import type { Task } from "@/lib/types";
import { useCreateTask, useUpdateTask } from "@/hooks/use-tasks";
import { useRole } from "@/hooks/use-role";

const schema = z.object({
  title: z.string().min(2, "Required"),
  description: z.string().optional(),
  // Any status id — workspaces can define custom ones beyond the built-ins.
  status: z.string().min(1),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assigneeIds: z.array(z.string()).min(1, "Pick at least one assignee"),
  dueDate: z.string().optional(),
  clientId: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  task?: Task;
}) {
  const { currentUser } = useRole();
  const create = useCreateTask();
  const update = useUpdateTask();
  const editing = !!task;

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
      assigneeIds: [currentUser.id],
    },
  });

  useEffect(() => {
    if (open) {
      reset(
        task
          ? {
              title: task.title,
              description: task.description,
              status: task.status,
              priority: task.priority,
              assigneeIds: task.assigneeIds,
              dueDate: task.dueDate?.slice(0, 10),
            }
          : { title: "", status: "todo", priority: "medium", assigneeIds: [currentUser.id] }
      );
    }
  }, [open, task, reset, currentUser.id]);

  function onSubmit(values: FormValues) {
    const payload = {
      ...values,
      dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : undefined,
    };
    if (editing && task) {
      update.mutate(
        { id: task.id, patch: payload },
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
            toast.success("Task created");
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
          <DialogTitle>{editing ? "Edit task" : "New task"}</DialogTitle>
          <DialogDescription>
            {editing ? "Update this task." : "Create a task and assign it to a teammate."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" {...register("title")} placeholder="Send proposal deck" />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register("description")} placeholder="Details…" />
          </div>

          <div className="grid grid-cols-2 gap-3">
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
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Assignees</Label>
              <Controller
                control={control}
                name="assigneeIds"
                render={({ field }) => (
                  <div className="flex min-h-10 items-center rounded-xl border border-input px-3 py-2">
                    <AssigneePicker value={field.value} onChange={field.onChange} />
                  </div>
                )}
              />
              {errors.assigneeIds && (
                <p className="text-xs text-destructive">{errors.assigneeIds.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dueDate">Due date</Label>
              <Input id="dueDate" type="date" {...register("dueDate")} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Client</Label>
            <Controller
              control={control}
              name="clientId"
              render={({ field }) => (
                <div className="flex min-h-10 items-center rounded-xl border border-input px-3 py-2">
                  <ClientPicker value={field.value} onChange={field.onChange} />
                </div>
              )}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {editing ? "Save changes" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
