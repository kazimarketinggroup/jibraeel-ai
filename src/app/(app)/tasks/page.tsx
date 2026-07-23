"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CalendarClock,
  Check,
  ChevronDown,
  Folder,
  ListChecks,
  Lock,
  MessageSquare,
  MoreVertical,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTasks, useUpdateTask, useUpdateTaskStatus } from "@/hooks/use-tasks";
import { useTaskComments } from "@/hooks/use-comments";
import { useRole } from "@/hooks/use-role";
import { InlineText } from "@/components/tasks/inline-text";
import { StatusPicker } from "@/components/tasks/status-picker";
import { DatePicker } from "@/components/tasks/date-picker";
import { TaskCommentDialog } from "@/components/tasks/task-comment-dialog";
import { AssigneePicker } from "@/components/tasks/assignee-picker";
import { ClientPicker } from "@/components/tasks/client-picker";
import { resolveStatus, useAllStatuses } from "@/store/status-store";
import { useTeam } from "@/hooks/use-team";
import { memberName } from "@/lib/lookups";
import type { Task, TaskPriority, TaskStatus } from "@/lib/types";
import { dateLabel, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";

// Reference-style status labels + muted B&W pill styling
const statusMeta: Record<TaskStatus, { label: string; cls: string }> = {
  todo: { label: "Not started", cls: "bg-muted text-muted-foreground" },
  in_progress: { label: "Waiting for review", cls: "bg-warning/10 text-warning" },
  done: { label: "Complete", cls: "bg-success/10 text-success" },
};

const priorityMeta: Record<TaskPriority, { label: string; dot: string }> = {
  low: { label: "Low", dot: "bg-muted-foreground" },
  medium: { label: "Medium", dot: "bg-info" },
  high: { label: "High", dot: "bg-warning" },
  urgent: { label: "Urgent", dot: "bg-danger" },
};

export default function TasksPage() {
  const { data: tasks, isLoading } = useTasks();
  const { data: team } = useTeam();
  const { isAdmin, isEmployee, currentUser, organization } = useRole();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [selected, setSelected] = useState<Task | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | undefined>();
  const [commentTask, setCommentTask] = useState<Task | null>(null);

  const filtered = useMemo(() => {
    let list = tasks ?? [];
    if (isEmployee) list = list.filter((t) => t.assigneeIds.includes(currentUser.id));
    if (query) {
      const q = query.toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(q));
    }
    if (statusFilter !== "all") list = list.filter((t) => t.status === statusFilter);
    if (assigneeFilter !== "all") list = list.filter((t) => t.assigneeIds.includes(assigneeFilter));
    // active first, done last
    return [...list].sort((a, b) => Number(a.status === "done") - Number(b.status === "done"));
  }, [tasks, isEmployee, currentUser.id, query, statusFilter, assigneeFilter]);

  function openTask(task: Task) {
    setSelected(task);
    setDetailOpen(true);
  }
  function openCreate() {
    setEditing(undefined);
    setFormOpen(true);
  }
  function openEdit(task: Task) {
    setEditing(task);
    setDetailOpen(false);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={organization?.name ? `Team Tasks | ${organization.name}` : "Team Tasks"}
        subtitle="Keep track of what's in motion, what's on deck, and what needs input — a living list that keeps the team aligned and moving."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New task
          </Button>
        }
      />

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {/* status view dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Folder className="h-4 w-4" />
              {statusFilter === "all" ? "All items" : statusMeta[statusFilter].label}
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            <DropdownMenuLabel>View</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setStatusFilter("all")}>All items</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStatusFilter("todo")}>Not started</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStatusFilter("in_progress")}>Waiting for review</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStatusFilter("done")}>Complete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

        {/* search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks…"
            className="h-9 w-44 rounded-full border border-input bg-background pl-9 pr-3 text-sm outline-none transition-all focus:w-56 focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {/* priority-ish filter placeholder icon */}
        <Button variant="outline" size="icon-sm" aria-label="Filters">
          <SlidersHorizontal className="h-4 w-4" />
        </Button>

        {/* assignee filter */}
        {!isEmployee && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                Assignee:
                <span className="font-normal text-muted-foreground">
                  {assigneeFilter === "all" ? "Anyone" : memberName(assigneeFilter).split(" ")[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-64 w-52 overflow-y-auto">
              <DropdownMenuItem onClick={() => setAssigneeFilter("all")}>Anyone</DropdownMenuItem>
              <DropdownMenuSeparator />
              {(team ?? []).filter((m) => m.status === "active").map((m) => (
                <DropdownMenuItem key={m.id} onClick={() => setAssigneeFilter(m.id)}>
                  <MemberAvatar member={{ name: m.name }} size="sm" />
                  {m.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <div className="ml-auto flex items-center gap-2">
          {(query || statusFilter !== "all" || assigneeFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => { setQuery(""); setStatusFilter("all"); setAssigneeFilter("all"); }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No tasks found"
          description="Adjust your filters, or create a new task to get started."
          action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> New task</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b bg-secondary/40 text-left text-xs font-medium text-muted-foreground">
                  <th className="w-10 px-4 py-3">
                    <Check className="h-3.5 w-3.5" />
                  </th>
                  <th className="px-2 py-3">Task Name</th>
                  <th className="px-4 py-3">Assignees</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="w-10 px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((task, i) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    index={i}
                    onOpen={() => openTask(task)}
                    onEdit={() => openEdit(task)}
                    onComment={() => setCommentTask(task)}
                    isAdmin={isAdmin}
                    isEmployee={isEmployee}
                    currentUserId={currentUser.id}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TaskDetailDialog task={selected} open={detailOpen} onOpenChange={setDetailOpen} onEdit={openEdit} />
      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} task={editing} />
      <TaskCommentDialog
        task={commentTask}
        open={!!commentTask}
        onOpenChange={(v) => !v && setCommentTask(null)}
      />
    </div>
  );
}

function TaskRow({
  task,
  index,
  onOpen,
  onEdit,
  onComment,
  isAdmin,
  isEmployee,
  currentUserId,
}: {
  task: Task;
  index: number;
  onOpen: () => void;
  onEdit: () => void;
  onComment: () => void;
  isAdmin: boolean;
  isEmployee: boolean;
  currentUserId: string;
}) {
  const updateStatus = useUpdateTaskStatus();
  const updateTask = useUpdateTask();
  const allStatuses = useAllStatuses();
  const { data: taskComments } = useTaskComments(task.id);

  const isAssignee = task.assigneeIds.includes(currentUserId);
  // Anyone who can edit the task can also edit its fields inline.
  const canEdit = isAdmin || (isEmployee && isAssignee);
  const canToggle = canEdit;
  const lockedForEmployee = isEmployee && !isAssignee;
  const status = resolveStatus(task.status, allStatuses);
  const done = !!status.isDone;
  const lockTitle = "Only the assignee or an admin can change this task";

  // Toggling is optimistic (see useUpdateTaskStatus), so the row turns green
  // the instant it's clicked rather than waiting on the request.
  function onToggle() {
    if (!canToggle) return;
    updateStatus.mutate({ id: task.id, status: done ? "todo" : "done" });
  }
  const prio = priorityMeta[task.priority];

  // Show a secondary "collaborator" pill (the person who assigned it) for realism.

  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, delay: index * 0.02 }}
      className={cn(
        "group border-b transition-colors last:border-0 hover:bg-accent/40",
        done && "bg-success/[0.04]"
      )}
    >
      {/* checkbox — click toggles complete, marks green instantly */}
      <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onToggle}
          disabled={!canToggle}
          aria-label={done ? "Mark as not complete" : "Mark as complete"}
          aria-pressed={done}
          title={
            canToggle
              ? done
                ? "Mark as not complete"
                : "Mark as complete"
              : "You can only complete tasks assigned to you"
          }
          className={cn(
            "flex h-5 w-5 items-center justify-center rounded-full border transition-all duration-200",
            done
              ? "border-success bg-success text-white"
              : "border-muted-foreground/40 bg-transparent",
            canToggle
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
      </td>

      {/* task name — click to edit inline */}
      <td className="px-2 py-3.5">
        <div className="flex items-center gap-2">
          <InlineText
            value={task.title}
            disabled={!canEdit}
            title={lockTitle}
            onSave={(title) => updateTask.mutate({ id: task.id, patch: { title } })}
            className={cn("font-medium", done && "text-muted-foreground line-through")}
            inputClassName="font-medium"
          />
          <button
            onClick={(e) => {
              e.stopPropagation();
              onComment();
            }}
            title="Comments"
            className="flex shrink-0 items-center gap-0.5 rounded-md px-1 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <MessageSquare className="h-3 w-3" />
            {taskComments?.length ?? 0}
          </button>
        </div>
      </td>

      {/* assignees — click to add or remove people */}
      <td className="px-4 py-3.5">
        <AssigneePicker
          value={task.assigneeIds}
          disabled={!canEdit}
          title={lockTitle}
          onChange={(assigneeIds) => updateTask.mutate({ id: task.id, patch: { assigneeIds } })}
        />
      </td>

      {/* client — which client this work is for */}
      <td className="px-4 py-3.5">
        <ClientPicker
          value={task.clientId}
          disabled={!canEdit}
          title={lockTitle}
          onChange={(clientId) => updateTask.mutate({ id: task.id, patch: { clientId } })}
        />
      </td>

      {/* status — click to change, or build a custom one */}
      <td className="px-4 py-3.5">
        <StatusPicker
          value={task.status}
          disabled={!canEdit}
          title={lockTitle}
          onChange={(statusId) => updateStatus.mutate({ id: task.id, status: statusId })}
        />
      </td>

      {/* priority */}
      <td className="px-4 py-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className={cn("h-2 w-2 rounded-full", prio.dot)} />
          {prio.label}
        </span>
      </td>

      {/* due date — click for the calendar picker */}
      <td className="px-4 py-3.5">
        <DatePicker
          value={task.dueDate}
          done={done}
          disabled={!canEdit}
          title={lockTitle}
          onChange={(dueDate) => updateTask.mutate({ id: task.id, patch: { dueDate } })}
        />
      </td>

      {/* row action */}
      <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-1">
          {lockedForEmployee && (
            <span title={lockTitle} className="flex items-center">
              <Lock className="h-3.5 w-3.5 text-muted-foreground/50" />
            </span>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-accent focus-visible:opacity-100 group-hover:opacity-100"
                aria-label="Task actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onComment}>
                <MessageSquare className="h-4 w-4" /> Comment
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onOpen}>Open details</DropdownMenuItem>
              {canEdit && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onEdit}>Edit in dialog</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </td>
    </motion.tr>
  );
}

function AssigneePill({
  name,
  locked,
  muted,
}: {
  name: string;
  locked?: boolean;
  muted?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5",
        muted ? "border-dashed opacity-70" : "border-border"
      )}
    >
      <MemberAvatar member={{ name }} size="sm" />
      <span className="text-xs font-medium">{name.split(" ")[0]} {name.split(" ")[1]?.charAt(0) ?? ""}{name.split(" ")[1] ? "." : ""}</span>
      {locked && <Lock className="h-3 w-3 text-muted-foreground" />}
    </span>
  );
}
