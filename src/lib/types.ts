// Domain models — shared across services, hooks, and components.

export type Role = "admin" | "employee";
export type MemberStatus = "active" | "suspended" | "pending";
export type OrgRole = "owner" | "admin" | "employee";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: Role;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  orgRole: OrgRole;
  status: MemberStatus;
  joinedAt: string; // ISO
  title?: string;
}

export type ClientStatus = "active" | "prospect" | "archived";

export interface Client {
  id: string;
  /** Primary contact name. */
  name: string;
  companyName: string;
  email: string;
  phone?: string;
  website?: string;
  address?: string;
  status: ClientStatus;
  /** Free-form notes / other relevant info. */
  notes?: string;
  /** Person on our side who owns the relationship. */
  ownerId?: string;
  createdAt: string;
}

// ---- Notes ----------------------------------------------------------------
export interface Note {
  id: string;
  title: string;
  body?: string;
  authorId?: string;
  createdAt: string;
  updatedAt: string;
}

// ---- Proposals ------------------------------------------------------------
export type ProposalStatus = "draft" | "sent" | "accepted" | "declined";

export interface Proposal {
  id: string;
  title: string;
  clientId?: string;
  clientName?: string;
  amount: number;
  status: ProposalStatus;
  notes?: string;
  authorId?: string;
  createdAt: string;
  updatedAt: string;
}

// ---- Support tickets ------------------------------------------------------
export type TicketStatus = "open" | "pending" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";

export interface Ticket {
  id: string;
  subject: string;
  body?: string;
  status: TicketStatus;
  priority: TicketPriority;
  openedBy?: string;
  assigneeId?: string;
  createdAt: string;
  updatedAt: string;
}

// ---- Chat -----------------------------------------------------------------
export type ConversationType = "direct" | "group";
export type AttachmentType = "image" | "video" | "pdf" | "file";

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId?: string;
  content?: string;
  attachmentUrl?: string;
  attachmentType?: AttachmentType;
  attachmentName?: string;
  attachmentSize?: number;
  createdAt: string;
  editedAt?: string;
}

export interface ConversationMember {
  id: string;
  conversationId: string;
  profileId: string;
  joinedAt: string;
  lastReadAt: string;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  name?: string;
  createdBy?: string;
  createdAt: string;
  members: ConversationMember[];
  lastMessage?: ChatMessage;
  /** Unread count for the current viewer, derived client-side. */
  unread: number;
}

// ---- Integrations ---------------------------------------------------------
export interface IntegrationConnection {
  id: string;
  provider: string; // catalogue key, e.g. 'slack'
  connected: boolean;
  metadata?: Record<string, unknown>;
  connectedBy?: string;
  connectedAt: string;
  updatedAt: string;
}

export type DealStage =
  | "lead"
  | "qualified"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

export const DEAL_STAGES: { id: DealStage; label: string }[] = [
  { id: "lead", label: "Lead" },
  { id: "qualified", label: "Qualified" },
  { id: "proposal", label: "Proposal" },
  { id: "negotiation", label: "Negotiation" },
  { id: "won", label: "Won" },
  { id: "lost", label: "Lost" },
];

export interface Deal {
  id: string;
  title: string;
  company: string;
  value: number;
  stage: DealStage;
  ownerId: string;
  createdAt: string;
  stageEnteredAt: string;
  contactName?: string;
  contactEmail?: string;
  notes?: string;
  probability?: number;
}

/**
 * Built-in statuses. Workspaces can also define custom statuses, so a task's
 * status is a plain string — `TaskStatus` documents the built-ins that carry
 * special meaning (`done` drives progress + completion styling).
 */
export type BuiltInTaskStatus = "todo" | "in_progress" | "done";
export type TaskStatus = BuiltInTaskStatus | (string & {});
export type TaskPriority = "low" | "medium" | "high" | "urgent";

/** A selectable status — built-in or workspace-defined. */
export interface StatusOption {
  id: string;
  label: string;
  /** Tailwind classes for the pill. */
  cls: string;
  /** Dot color class used in the picker. */
  dot: string;
  /** Built-ins can't be deleted. */
  builtIn?: boolean;
  /** Treated as complete (strikethrough, counts toward progress). */
  isDone?: boolean;
}

export const BUILT_IN_STATUSES: StatusOption[] = [
  { id: "todo", label: "Not started", cls: "bg-muted text-muted-foreground", dot: "bg-muted-foreground", builtIn: true },
  { id: "in_progress", label: "In progress", cls: "bg-info/10 text-info", dot: "bg-info", builtIn: true },
  { id: "review", label: "Waiting for review", cls: "bg-warning/10 text-warning", dot: "bg-warning", builtIn: true },
  { id: "done", label: "Complete", cls: "bg-success/10 text-success", dot: "bg-success", builtIn: true, isDone: true },
];

/** Palette offered when creating a custom status. */
export const STATUS_COLORS = [
  { name: "Gray", cls: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
  { name: "Blue", cls: "bg-info/10 text-info", dot: "bg-info" },
  { name: "Amber", cls: "bg-warning/10 text-warning", dot: "bg-warning" },
  { name: "Green", cls: "bg-success/10 text-success", dot: "bg-success" },
  { name: "Red", cls: "bg-danger/10 text-danger", dot: "bg-danger" },
  { name: "Navy", cls: "bg-brand/10 text-brand", dot: "bg-brand" },
];

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Everyone working on this task. Always has at least one entry. */
  assigneeIds: string[];
  assignedById: string;
  dueDate?: string;
  projectId?: string;
  dealId?: string;
  /** Which client this work is for. */
  clientId?: string;
  createdAt: string;
}

/** First assignee — used for grouping and single-avatar displays. */
export function primaryAssignee(task: Task): string {
  return task.assigneeIds[0] ?? "";
}

/** Is this person one of the task's assignees? */
export function isAssignedTo(task: Task, userId: string): boolean {
  return task.assigneeIds.includes(userId);
}

export type ProjectStatus = "planning" | "active" | "on_hold" | "completed";
export type ProjectMemberRole = "lead" | "reviewer" | "contributor";

export interface ProjectMember {
  memberId: string;
  role: ProjectMemberRole;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  progress: number; // 0-100
  members: ProjectMember[];
  createdAt: string;
  dueDate?: string;
}

export type InvoiceStatus = "draft" | "pending" | "paid" | "overdue";

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  number: string;
  /** Link to the client record, when picked from the client list. */
  clientId?: string;
  clientName: string;
  clientEmail?: string;
  clientAddress?: string;
  /** Set when the invoice has been emailed to the client. */
  sentAt?: string;
  status: InvoiceStatus;
  issuedAt: string;
  dueAt: string;
  lineItems: InvoiceLineItem[];
  taxRate: number; // percentage
  notes?: string;
}

export type NotificationType = "deal" | "task" | "invoice" | "project" | "team" | "system";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  actorName?: string;
}

export type EventType = "meeting" | "task_due" | "invoice_due" | "custom";

export interface EventAttendee {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  type: EventType;
  startTime: string; // ISO
  endTime?: string; // ISO, optional for all-day/due-date items
  allDay: boolean;
  description?: string;
  location?: string; // physical address or meeting link
  attendees?: EventAttendee[];
  linkedTaskId?: string;
  linkedInvoiceId?: string;
  linkedDealId?: string;
  color?: string; // derived from type, never set by hand
}

/**
 * Event-type presentation. Muted status dots, consistent with the badge
 * convention used elsewhere in the app.
 */
export const EVENT_TYPE_META: Record<
  EventType,
  { label: string; dot: string; pill: string; bar: string }
> = {
  meeting: {
    label: "Meeting",
    dot: "bg-muted-foreground",
    pill: "bg-muted text-foreground",
    bar: "bg-muted-foreground",
  },
  task_due: {
    label: "Task due",
    dot: "bg-warning",
    pill: "bg-warning/10 text-warning",
    bar: "bg-warning",
  },
  invoice_due: {
    label: "Invoice due",
    dot: "bg-danger",
    pill: "bg-danger/10 text-danger",
    bar: "bg-danger",
  },
  custom: {
    label: "Custom",
    dot: "bg-info",
    pill: "bg-info/10 text-info",
    bar: "bg-info",
  },
};

/** Auto-generated events mirror another record and can't be edited here. */
export function isSyncedEvent(event: CalendarEvent): boolean {
  return !!(event.linkedTaskId || event.linkedInvoiceId);
}

export type ActivityType =
  | "deal_created"
  | "deal_moved"
  | "deal_won"
  | "task_created"
  | "task_completed"
  | "invoice_sent"
  | "invoice_paid"
  | "member_joined"
  | "comment_added";

export interface Activity {
  id: string;
  type: ActivityType;
  actorName: string;
  message: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  kind: "file" | "link";
  name: string;
  /** Data URL for files, href for links. */
  url: string;
  /** Bytes, files only. */
  size?: number;
  mimeType?: string;
}

export interface Comment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
  /** What this comment is attached to. */
  projectId?: string;
  taskId?: string;
  attachments?: Attachment[];
}

// Derived helpers
export function invoiceSubtotal(inv: Pick<Invoice, "lineItems">) {
  return inv.lineItems.reduce((s, li) => s + li.quantity * li.unitPrice, 0);
}
export function invoiceTax(inv: Pick<Invoice, "lineItems" | "taxRate">) {
  return invoiceSubtotal(inv) * (inv.taxRate / 100);
}
export function invoiceTotal(inv: Pick<Invoice, "lineItems" | "taxRate">) {
  return invoiceSubtotal(inv) + invoiceTax(inv);
}
