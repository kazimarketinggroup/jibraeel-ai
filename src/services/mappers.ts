// Row → model translation. The database speaks snake_case; the app speaks
// camelCase. Keeping the conversion here means components never see raw rows.

import type {
  Activity,
  AppNotification,
  CalendarEvent,
  ChatMessage,
  Client,
  Comment,
  Conversation,
  ConversationMember,
  Deal,
  IntegrationConnection,
  Invoice,
  Note,
  Project,
  Proposal,
  Task,
  TeamMember,
  Ticket,
} from "@/lib/types";


export function toChatMessage(r: any): ChatMessage {
  return {
    id: r.id,
    conversationId: r.conversation_id,
    senderId: r.sender_id ?? undefined,
    content: r.content ?? undefined,
    attachmentUrl: r.attachment_url ?? undefined,
    attachmentType: r.attachment_type ?? undefined,
    attachmentName: r.attachment_name ?? undefined,
    attachmentSize: r.attachment_size ?? undefined,
    createdAt: r.created_at,
    editedAt: r.edited_at ?? undefined,
  };
}

export function toConversationMember(r: any): ConversationMember {
  return {
    id: r.id,
    conversationId: r.conversation_id,
    profileId: r.profile_id,
    joinedAt: r.joined_at,
    lastReadAt: r.last_read_at,
  };
}

export function toConversation(r: any): Conversation {
  const members = (r.conversation_members ?? []).map(toConversationMember);
  return {
    id: r.id,
    type: r.type,
    name: r.name ?? undefined,
    createdBy: r.created_by ?? undefined,
    createdAt: r.created_at,
    members,
    lastMessage: undefined,
    unread: 0,
  };
}

export function toIntegration(r: any): IntegrationConnection {
  return {
    id: r.id,
    provider: r.provider,
    connected: r.connected,
    metadata: r.metadata ?? undefined,
    connectedBy: r.connected_by ?? undefined,
    connectedAt: r.connected_at,
    updatedAt: r.updated_at,
  };
}


export function toNote(r: any): Note {
  return {
    id: r.id,
    title: r.title,
    body: r.body ?? undefined,
    authorId: r.author_id ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function toProposal(r: any): Proposal {
  return {
    id: r.id,
    title: r.title,
    clientId: r.client_id ?? undefined,
    clientName: r.client_name ?? undefined,
    amount: Number(r.amount ?? 0),
    status: r.status,
    notes: r.notes ?? undefined,
    authorId: r.author_id ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function toTicket(r: any): Ticket {
  return {
    id: r.id,
    subject: r.subject,
    body: r.body ?? undefined,
    status: r.status,
    priority: r.priority,
    openedBy: r.opened_by ?? undefined,
    assigneeId: r.assignee_id ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function toClient(r: any): Client {
  return {
    id: r.id,
    name: r.name,
    companyName: r.company_name,
    email: r.email,
    phone: r.phone ?? undefined,
    website: r.website ?? undefined,
    address: r.address ?? undefined,
    status: r.status,
    notes: r.notes ?? undefined,
    ownerId: r.owner_id ?? undefined,
    createdAt: r.created_at,
  };
}

export function toDeal(r: any): Deal {
  return {
    id: r.id,
    title: r.title,
    company: r.company,
    value: Number(r.value),
    stage: r.stage,
    ownerId: r.owner_id ?? "",
    createdAt: r.created_at,
    stageEnteredAt: r.stage_entered_at,
    contactName: r.contact_name ?? undefined,
    contactEmail: r.contact_email ?? undefined,
    notes: r.notes ?? undefined,
    probability: r.probability ?? undefined,
  };
}

export function toTeamMember(r: any): TeamMember {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    avatarUrl: r.avatar_url ?? undefined,
    orgRole: r.org_role,
    status: r.status,
    joinedAt: r.joined_at,
    title: r.title ?? undefined,
  };
}

/** Tasks arrive with their assignee join rows attached. */
export function toTask(r: any): Task {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? undefined,
    status: r.status,
    priority: r.priority,
    assigneeIds: (r.task_assignees ?? []).map((a: any) => a.user_id),
    assignedById: r.assigned_by_id ?? "",
    dueDate: r.due_date ?? undefined,
    projectId: r.project_id ?? undefined,
    dealId: r.deal_id ?? undefined,
    clientId: r.client_id ?? undefined,
    createdAt: r.created_at,
  };
}

export function toProject(r: any): Project {
  return {
    id: r.id,
    name: r.name,
    description: r.description ?? undefined,
    status: r.status,
    progress: r.progress ?? 0,
    members: (r.project_members ?? []).map((m: any) => ({
      memberId: m.user_id,
      role: m.role,
    })),
    createdAt: r.created_at,
    dueDate: r.due_date ?? undefined,
  };
}

export function toInvoice(r: any): Invoice {
  return {
    id: r.id,
    number: r.number,
    clientId: r.client_id ?? undefined,
    clientName: r.client_name,
    clientEmail: r.client_email ?? undefined,
    clientAddress: r.client_address ?? undefined,
    sentAt: r.sent_at ?? undefined,
    status: r.status,
    issuedAt: r.issued_at,
    dueAt: r.due_at,
    taxRate: Number(r.tax_rate),
    notes: r.notes ?? undefined,
    lineItems: (r.invoice_line_items ?? [])
      .slice()
      .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((li: any) => ({
        id: li.id,
        description: li.description ?? "",
        quantity: Number(li.quantity),
        unitPrice: Number(li.unit_price),
      })),
  };
}

export function toCalendarEvent(r: any): CalendarEvent {
  return {
    id: r.id,
    title: r.title,
    type: r.type,
    startTime: r.start_time,
    endTime: r.end_time ?? undefined,
    allDay: r.all_day,
    description: r.description ?? undefined,
    location: r.location ?? undefined,
    attendees: (r.event_attendees ?? []).map((a: any) => ({
      id: a.user_id,
      name: a.profiles?.name ?? "",
      avatarUrl: a.profiles?.avatar_url ?? undefined,
    })),
    linkedTaskId: r.linked_task_id ?? undefined,
    linkedInvoiceId: r.linked_invoice_id ?? undefined,
    linkedDealId: r.linked_deal_id ?? undefined,
  };
}

export function toComment(r: any): Comment {
  return {
    id: r.id,
    authorId: r.author_id,
    body: r.body,
    createdAt: r.created_at,
    projectId: r.project_id ?? undefined,
    taskId: r.task_id ?? undefined,
    attachments: (r.comment_attachments ?? []).map((a: any) => ({
      id: a.id,
      kind: a.kind,
      name: a.name,
      url: a.url,
      size: a.size_bytes ?? undefined,
      mimeType: a.mime_type ?? undefined,
    })),
  };
}

export function toNotification(r: any): AppNotification {
  return {
    id: r.id,
    type: r.type,
    title: r.title,
    body: r.body,
    createdAt: r.created_at,
    read: r.read,
    actorName: r.actor_name ?? undefined,
  };
}

export function toActivity(r: any): Activity {
  return {
    id: r.id,
    type: r.type,
    actorName: r.actor_name,
    message: r.message,
    createdAt: r.created_at,
  };
}
