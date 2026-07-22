import { Badge } from "@/components/ui/badge";
import type {
  DealStage,
  InvoiceStatus,
  MemberStatus,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "outline" | "success" | "warning" | "danger" | "info" | "muted";

const dealStageMap: Record<DealStage, { label: string; variant: BadgeVariant }> = {
  lead: { label: "Lead", variant: "muted" },
  qualified: { label: "Qualified", variant: "info" },
  proposal: { label: "Proposal", variant: "info" },
  negotiation: { label: "Negotiation", variant: "warning" },
  won: { label: "Won", variant: "success" },
  lost: { label: "Lost", variant: "danger" },
};

const invoiceMap: Record<InvoiceStatus, { label: string; variant: BadgeVariant }> = {
  paid: { label: "Paid", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
  overdue: { label: "Overdue", variant: "danger" },
  draft: { label: "Draft", variant: "muted" },
};

const taskStatusMap: Record<TaskStatus, { label: string; variant: BadgeVariant }> = {
  todo: { label: "To Do", variant: "muted" },
  in_progress: { label: "In Progress", variant: "info" },
  done: { label: "Done", variant: "success" },
};

const priorityMap: Record<TaskPriority, { label: string; dot: string }> = {
  low: { label: "Low", dot: "bg-muted-foreground" },
  medium: { label: "Medium", dot: "bg-info" },
  high: { label: "High", dot: "bg-warning" },
  urgent: { label: "Urgent", dot: "bg-danger" },
};

const projectMap: Record<ProjectStatus, { label: string; variant: BadgeVariant }> = {
  planning: { label: "Planning", variant: "muted" },
  active: { label: "Active", variant: "info" },
  on_hold: { label: "On Hold", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
};

const memberMap: Record<MemberStatus, { label: string; variant: BadgeVariant }> = {
  active: { label: "Active", variant: "success" },
  suspended: { label: "Suspended", variant: "danger" },
  pending: { label: "Pending", variant: "warning" },
};

export function DealStageBadge({ stage }: { stage: DealStage }) {
  const m = dealStageMap[stage];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

const invoiceDot: Record<InvoiceStatus, string> = {
  paid: "bg-success",
  pending: "bg-warning",
  overdue: "bg-danger",
  draft: "bg-muted-foreground",
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const m = invoiceMap[status];
  return (
    <Badge variant={m.variant}>
      <span className={cn("h-1.5 w-1.5 rounded-full", invoiceDot[status])} />
      {m.label}
    </Badge>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const m = taskStatusMap[status];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const m = priorityMap[priority];
  return (
    <Badge variant="outline" className="gap-1.5">
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
      {m.label}
    </Badge>
  );
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const m = projectMap[status];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

export function MemberStatusBadge({ status }: { status: MemberStatus }) {
  const m = memberMap[status];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}
