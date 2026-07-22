"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ListChecks,
  Lock,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectStatusBadge, PriorityBadge } from "@/components/shared/status-badge";
import { ProgressBar } from "@/components/shared/progress-bar";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { CommentThread } from "@/components/shared/comment-thread";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { EmptyState } from "@/components/shared/empty-state";
import { AddMemberDialog } from "@/components/projects/add-member-dialog";
import { ProjectTaskDialog } from "@/components/projects/project-task-dialog";
import {
  useCompleteProject,
  useProject,
  useRemoveProjectMember,
  useReopenProject,
} from "@/hooks/use-projects";
import { useDeleteTask, useTasks, useUpdateTaskStatus } from "@/hooks/use-tasks";
import { useProjectComments } from "@/hooks/use-comments";
import { useRole } from "@/hooks/use-role";
import { memberById, memberName } from "@/lib/lookups";
import type { Project, Task } from "@/lib/types";
import {
  canCreateProjectTask,
  canDeleteTask,
  canEditTask,
  canManageProject,
  canToggleTask,
  canViewProject,
} from "@/lib/permissions";
import { dateLabel, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";

const roleLabels = { lead: "Lead", reviewer: "Reviewer", contributor: "Contributor" } as const;

export default function ProjectDetailPage({ params }: { params: { id: string } }) {
  const { currentUser, role } = useRole();
  const actor = { id: currentUser.id, role };

  const { data: project, isLoading } = useProject(params.id);
  const { data: allTasks } = useTasks();
  const { data: comments } = useProjectComments(params.id);

  const removeMember = useRemoveProjectMember();
  const completeProject = useCompleteProject();
  const reopenProject = useReopenProject();
  const deleteTask = useDeleteTask();

  const [addOpen, setAddOpen] = useState(false);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const [confirmComplete, setConfirmComplete] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const projectTasks = useMemo(
    () => allTasks?.filter((t) => t.projectId === params.id) ?? [],
    [allTasks, params.id]
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" asChild>
          <Link href="/projects">
            <ArrowLeft className="h-4 w-4" /> Back to projects
          </Link>
        </Button>
        <p className="text-muted-foreground">Project not found.</p>
      </div>
    );
  }

  // Employees who aren't members shouldn't see the project at all.
  if (!canViewProject(actor, project)) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/projects">
            <ArrowLeft className="h-4 w-4" /> Projects
          </Link>
        </Button>
        <EmptyState
          icon={Lock}
          title="You don't have access to this project"
          description="Ask an admin to add you as a member if you need to collaborate here."
        />
      </div>
    );
  }

  const canManage = canManageProject(actor);
  const isCompleted = project.status === "completed";
  const doneCount = projectTasks.filter((t) => t.status === "done").length;
  const myTasks = projectTasks.filter((t) => t.assigneeIds.includes(currentUser.id));

  function openCreateTask() {
    setEditingTask(undefined);
    setTaskDialogOpen(true);
  }
  function openEditTask(task: Task) {
    setEditingTask(task);
    setTaskDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/projects">
          <ArrowLeft className="h-4 w-4" /> Projects
        </Link>
      </Button>

      <PageHeader
        title={project.name}
        subtitle={project.description || "No description provided."}
        action={
          <div className="flex items-center gap-2">
            <ProjectStatusBadge status={project.status} />
            {canManage &&
              (isCompleted ? (
                <Button
                  variant="outline"
                  onClick={() =>
                    reopenProject.mutate(project.id, {
                      onSuccess: () => toast.success("Project reopened"),
                    })
                  }
                >
                  <RotateCcw className="h-4 w-4" /> Reopen
                </Button>
              ) : (
                <Button onClick={() => setConfirmComplete(true)}>
                  <CheckCircle2 className="h-4 w-4" /> Mark complete
                </Button>
              ))}
          </div>
        }
      />

      {isCompleted && (
        <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/5 px-4 py-3 text-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
          <span>
            This project is complete.{" "}
            <span className="text-muted-foreground">
              {canManage ? "Reopen it to make further changes." : "Ask an admin to reopen it if work remains."}
            </span>
          </span>
        </div>
      )}

      {!canManage && !isCompleted && (
        <RoleLockedBanner message="You can update and complete the tasks assigned to you, and comment on this project. Only admins can assign work or change project settings." />
      )}

      {/* progress summary */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-6 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium">Progress</span>
                <span className="tabular-nums text-muted-foreground">
                  {doneCount} of {projectTasks.length} tasks · {project.progress}%
                </span>
              </div>
              <ProgressBar value={project.progress} />
            </div>
            <Stat label="Members" value={String(project.members.length)} icon={Users} />
            <Stat
              label="Due"
              value={project.dueDate ? dateLabel(project.dueDate) : "—"}
              icon={CalendarDays}
            />
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tasks ({projectTasks.length})</TabsTrigger>
          <TabsTrigger value="members">Members ({project.members.length})</TabsTrigger>
          <TabsTrigger value="comments">Comments ({comments?.length ?? 0})</TabsTrigger>
        </TabsList>

        {/* ---------- TASKS ---------- */}
        <TabsContent value="tasks" className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {canManage
                ? "Tasks grouped by the person they're assigned to."
                : `You have ${myTasks.length} task${myTasks.length === 1 ? "" : "s"} in this project.`}
            </p>
            {canCreateProjectTask(actor) && !isCompleted && (
              <Button size="sm" onClick={openCreateTask}>
                <Plus className="h-4 w-4" /> Assign task
              </Button>
            )}
          </div>

          {projectTasks.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="No tasks yet"
              description={
                canManage
                  ? "Assign the first task to a project member to get started."
                  : "No work has been assigned in this project yet."
              }
              action={
                canCreateProjectTask(actor) && !isCompleted ? (
                  <Button onClick={openCreateTask}>
                    <Plus className="h-4 w-4" /> Assign task
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <TasksByAssignee
              project={project}
              tasks={projectTasks}
              actor={actor}
              isCompleted={isCompleted}
              onEdit={openEditTask}
              onDelete={setDeleteTarget}
            />
          )}
        </TabsContent>

        {/* ---------- MEMBERS ---------- */}
        <TabsContent value="members">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Members</CardTitle>
              {canManage && (
                <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
                  <UserPlus className="h-3.5 w-3.5" /> Add member
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-2">
              {project.members.map((pm) => {
                const m = memberById(pm.memberId);
                if (!m) return null;
                const assigned = projectTasks.filter((t) => t.assigneeIds.includes(pm.memberId));
                const done = assigned.filter((t) => t.status === "done").length;
                return (
                  <div key={pm.memberId} className="flex items-center gap-3 rounded-xl border p-3">
                    <MemberAvatar member={{ name: m.name }} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {m.name}
                        {m.id === currentUser.id && (
                          <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{m.email}</p>
                    </div>
                    <span className="hidden text-xs tabular-nums text-muted-foreground sm:block">
                      {done}/{assigned.length} tasks
                    </span>
                    <Badge variant="muted">{roleLabels[pm.role]}</Badge>
                    {canManage && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                          removeMember.mutate(
                            { id: project.id, memberId: pm.memberId },
                            { onSuccess: () => toast.success("Member removed") }
                          )
                        }
                        aria-label={`Remove ${m.name}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                );
              })}
              {project.members.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No members yet. Add teammates to start assigning work.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---------- COMMENTS ---------- */}
        <TabsContent value="comments">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" /> Discussion
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Everyone on this project can post here.
              </p>
            </CardHeader>
            <CardContent>
              <CommentThread
                projectId={project.id}
                placeholder={`Share an update with the ${project.name} team…`}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AddMemberDialog project={project} open={addOpen} onOpenChange={setAddOpen} />
      <ProjectTaskDialog
        project={project}
        task={editingTask}
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
      />
      <ConfirmDialog
        open={confirmComplete}
        onOpenChange={setConfirmComplete}
        title="Mark project as complete?"
        description={`"${project.name}" will be marked complete and set to 100%. You can reopen it later if needed.`}
        confirmLabel="Mark complete"
        destructive={false}
        onConfirm={() =>
          completeProject.mutate(project.id, {
            onSuccess: () => toast.success("Project marked complete"),
          })
        }
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete task?"
        description={`"${deleteTarget?.title}" will be permanently deleted from this project.`}
        confirmLabel="Delete task"
        onConfirm={() =>
          deleteTarget &&
          deleteTask.mutate(deleteTarget.id, {
            onSuccess: () => toast.success("Task deleted"),
          })
        }
      />
    </div>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Users;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

/** Tasks grouped by assignee — the core of the project workflow. */
function TasksByAssignee({
  project,
  tasks,
  actor,
  isCompleted,
  onEdit,
  onDelete,
}: {
  project: Project;
  tasks: Task[];
  actor: { id: string; role: "admin" | "employee" };
  isCompleted: boolean;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
}) {
  // Group by assignee, showing the current user first.
  const groups = useMemo(() => {
    // A task with several assignees appears under each of them.
    const byAssignee = new Map<string, Task[]>();
    tasks.forEach((t) => {
      t.assigneeIds.forEach((id) => {
        const list = byAssignee.get(id) ?? [];
        list.push(t);
        byAssignee.set(id, list);
      });
    });
    return Array.from(byAssignee.entries()).sort(([a], [b]) => {
      if (a === actor.id) return -1;
      if (b === actor.id) return 1;
      return memberName(a).localeCompare(memberName(b));
    });
  }, [tasks, actor.id]);

  return (
    <div className="space-y-6">
      {groups.map(([assigneeId, list]) => {
        const done = list.filter((t) => t.status === "done").length;
        const isMe = assigneeId === actor.id;
        return (
          <div key={assigneeId}>
            <div className="mb-3 flex items-center gap-2.5">
              <MemberAvatar member={{ name: memberName(assigneeId) }} size="sm" />
              <span className="font-medium">{memberName(assigneeId)}</span>
              {isMe && <Badge variant="muted">You</Badge>}
              <span className="text-sm text-muted-foreground">
                {done}/{list.length} complete
              </span>
            </div>
            <div className="space-y-2.5">
              {list.map((task, i) => (
                <ProjectTaskRow
                  key={task.id}
                  task={task}
                  index={i}
                  actor={actor}
                  isCompleted={isCompleted}
                  onEdit={() => onEdit(task)}
                  onDelete={() => onDelete(task)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ProjectTaskRow({
  task,
  index,
  actor,
  isCompleted,
  onEdit,
  onDelete,
}: {
  task: Task;
  index: number;
  actor: { id: string; role: "admin" | "employee" };
  isCompleted: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const updateStatus = useUpdateTaskStatus();
  const done = task.status === "done";

  const mayToggle = canToggleTask(actor, task) && !isCompleted;
  const mayEdit = canEditTask(actor, task) && !isCompleted;
  const mayDelete = canDeleteTask(actor) && !isCompleted;
  const lockedForMe = !canEditTask(actor, task);

  function toggle() {
    if (!mayToggle) return;
    updateStatus.mutate({ id: task.id, status: done ? "todo" : "done" });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      className={cn(
        "group flex items-start gap-3 rounded-xl border bg-card p-3.5 transition-colors",
        done && "bg-success/[0.04]"
      )}
    >
      <button
        onClick={toggle}
        disabled={!mayToggle}
        aria-label={done ? "Mark as not complete" : "Mark as complete"}
        aria-pressed={done}
        title={
          isCompleted
            ? "Project is complete"
            : mayToggle
            ? done
              ? "Mark as not complete"
              : "Mark as complete"
            : "Only the assignee or an admin can complete this task"
        }
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200",
          done ? "border-success bg-success text-white" : "border-muted-foreground/40",
          mayToggle
            ? "cursor-pointer hover:scale-110 hover:border-success active:scale-95"
            : "cursor-not-allowed opacity-50"
        )}
      >
        {done && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 22 }}
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </motion.span>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm font-medium leading-snug",
            done && "text-muted-foreground line-through"
          )}
        >
          {task.title}
        </p>
        {task.description && (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{task.description}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <PriorityBadge priority={task.priority} />
          {task.dueDate && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-xs text-muted-foreground",
                isOverdue(task.dueDate) && !done && "font-medium text-danger"
              )}
            >
              <CalendarDays className="h-3 w-3" />
              {dateLabel(task.dueDate)}
              {isOverdue(task.dueDate) && !done && " · overdue"}
            </span>
          )}
          <span className="text-xs text-muted-foreground">
            by {memberName(task.assignedById)}
          </span>
          {lockedForMe && (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              <Lock className="h-3 w-3" /> View only
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        {mayEdit && (
          <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Edit task">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        )}
        {mayDelete && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onDelete}
            aria-label="Delete task"
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </motion.div>
  );
}
