"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Check } from "lucide-react";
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
import { MemberAvatar } from "@/components/shared/avatar-stack";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateProject } from "@/hooks/use-projects";
import { useRole } from "@/hooks/use-role";
import { useTeam } from "@/hooks/use-team";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2, "Required"),
  description: z.string().optional(),
  status: z.enum(["planning", "active", "on_hold", "completed"]),
  dueDate: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

export function ProjectFormDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const create = useCreateProject();
  const { currentUser } = useRole();
  const { data: team } = useTeam();
  const [assignees, setAssignees] = useState<string[]>([]);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", status: "planning" },
  });

  // Everyone in the workspace except the creator — the creator is always the
  // lead, so they're not offered as a pickable assignee.
  const assignable = (team ?? []).filter(
    (m) => m.status === "active" && m.id !== currentUser.id
  );

  function toggle(id: string) {
    setAssignees((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function onSubmit(values: FormValues) {
    create.mutate(
      {
        name: values.name,
        description: values.description,
        status: values.status,
        dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : undefined,
        // Creator leads; everyone picked joins as a contributor.
        members: [
          { memberId: currentUser.id, role: "lead" as const },
          ...assignees.map((id) => ({ memberId: id, role: "contributor" as const })),
        ],
      },
      {
        onSuccess: () => {
          toast.success("Project created");
          reset();
          setAssignees([]);
          onOpenChange(false);
        },
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
          <DialogDescription>Spin up a project and start assigning work.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} placeholder="Q4 Launch" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register("description")} placeholder="What's this project about?" />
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
                      <SelectItem value="planning">Planning</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="on_hold">On Hold</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pdue">Due date</Label>
              <Input id="pdue" type="date" {...register("dueDate")} />
            </div>
          </div>

          {/* Assign teammates up front, rather than adding them one by one
              afterward. The creator is the lead automatically. */}
          <div className="space-y-1.5">
            <Label>Assign team members</Label>
            {assignable.length === 0 ? (
              <p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
                No other members yet. Invite teammates from the Team page, then assign them here.
              </p>
            ) : (
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border p-1">
                {assignable.map((m) => {
                  const picked = assignees.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggle(m.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors",
                        picked ? "bg-accent/50" : "hover:bg-accent/30"
                      )}
                    >
                      <MemberAvatar member={{ name: m.name }} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{m.name}</p>
                        <p className="truncate text-xs capitalize text-muted-foreground">
                          {m.title ?? m.orgRole}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                          picked ? "border-foreground bg-foreground text-background" : "border-input"
                        )}
                      >
                        {picked && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {assignees.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {assignees.length} teammate{assignees.length > 1 ? "s" : ""} will join as
                contributors.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending}>
              Create project
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
