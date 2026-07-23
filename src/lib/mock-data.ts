import type {
  Activity,
  AppNotification,
  CalendarEvent,
  Client,
  Comment,
  EventAttendee,
  Deal,
  Invoice,
  Project,
  Task,
  TeamMember,
  User,
} from "./types";

// Current signed-in user. Toggle role via the Zustand store to preview both views.
export const CURRENT_USER_ADMIN: User = {
  id: "u1",
  name: "Alex Morgan",
  email: "alex@dealflow.io",
  role: "admin",
  avatarUrl: undefined,
};

export const CURRENT_USER_EMPLOYEE: User = {
  id: "u4",
  name: "Jordan Lee",
  email: "jordan@dealflow.io",
  role: "employee",
  avatarUrl: undefined,
};

export const MOCK_TEAM: TeamMember[] = [
  { id: "u1", name: "Alex Morgan", email: "alex@dealflow.io", orgRole: "owner", status: "active", joinedAt: "2023-01-12", title: "Founder & CEO" },
  { id: "u2", name: "Sarah Chen", email: "sarah@dealflow.io", orgRole: "admin", status: "active", joinedAt: "2023-02-04", title: "Head of Sales" },
  { id: "u3", name: "Marcus Bell", email: "marcus@dealflow.io", orgRole: "admin", status: "active", joinedAt: "2023-03-18", title: "Operations Lead" },
  { id: "u4", name: "Jordan Lee", email: "jordan@dealflow.io", orgRole: "employee", status: "active", joinedAt: "2023-05-22", title: "Account Executive" },
  { id: "u5", name: "Priya Nair", email: "priya@dealflow.io", orgRole: "employee", status: "active", joinedAt: "2023-06-01", title: "SDR" },
  { id: "u6", name: "Diego Ramos", email: "diego@dealflow.io", orgRole: "employee", status: "active", joinedAt: "2023-08-14", title: "Account Executive" },
  { id: "u7", name: "Emma Wilson", email: "emma@dealflow.io", orgRole: "employee", status: "suspended", joinedAt: "2023-09-30", title: "Support" },
  { id: "u8", name: "Noah Kim", email: "noah@dealflow.io", orgRole: "employee", status: "pending", joinedAt: "2024-01-08", title: "Designer" },
];

const now = new Date();
function daysAgo(n: number) {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d.toISOString();
}
function daysAhead(n: number) {
  const d = new Date(now);
  d.setDate(d.getDate() + n);
  return d.toISOString();
}

export const MOCK_DEALS: Deal[] = [
  { id: "d1", title: "Enterprise rollout", company: "Northwind Labs", value: 48000, stage: "negotiation", ownerId: "u2", createdAt: daysAgo(40), stageEnteredAt: daysAgo(4), contactName: "Rita Vasquez", probability: 70 },
  { id: "d2", title: "Annual license renewal", company: "Contoso", value: 24000, stage: "proposal", ownerId: "u4", createdAt: daysAgo(22), stageEnteredAt: daysAgo(6), contactName: "Tom Ferris", probability: 55 },
  { id: "d3", title: "Pilot expansion", company: "Globex", value: 15500, stage: "qualified", ownerId: "u4", createdAt: daysAgo(14), stageEnteredAt: daysAgo(3), contactName: "Lena Ford", probability: 40 },
  { id: "d4", title: "New logo — SMB", company: "Initech", value: 8200, stage: "lead", ownerId: "u5", createdAt: daysAgo(5), stageEnteredAt: daysAgo(5), contactName: "Bill Lumbergh", probability: 20 },
  { id: "d5", title: "Platform migration", company: "Umbrella Co", value: 62000, stage: "proposal", ownerId: "u2", createdAt: daysAgo(30), stageEnteredAt: daysAgo(9), contactName: "Ada Wong", probability: 60 },
  { id: "d6", title: "Seat upsell", company: "Stark Industries", value: 32000, stage: "won", ownerId: "u6", createdAt: daysAgo(50), stageEnteredAt: daysAgo(2), contactName: "Pepper Potts", probability: 100 },
  { id: "d7", title: "Marketing suite", company: "Wayne Enterprises", value: 41000, stage: "won", ownerId: "u2", createdAt: daysAgo(60), stageEnteredAt: daysAgo(7), contactName: "Lucius Fox", probability: 100 },
  { id: "d8", title: "Trial conversion", company: "Hooli", value: 12000, stage: "lost", ownerId: "u6", createdAt: daysAgo(35), stageEnteredAt: daysAgo(10), contactName: "Gavin Belson", probability: 0 },
  { id: "d9", title: "Regional expansion", company: "Cyberdyne", value: 55000, stage: "negotiation", ownerId: "u4", createdAt: daysAgo(28), stageEnteredAt: daysAgo(1), contactName: "Miles Dyson", probability: 65 },
  { id: "d10", title: "Data add-on", company: "Soylent Corp", value: 9800, stage: "qualified", ownerId: "u5", createdAt: daysAgo(11), stageEnteredAt: daysAgo(4), contactName: "Joseph Cohen", probability: 35 },
  { id: "d11", title: "Onboarding package", company: "Massive Dynamic", value: 18500, stage: "lead", ownerId: "u4", createdAt: daysAgo(3), stageEnteredAt: daysAgo(3), contactName: "Nina Sharp", probability: 25 },
  { id: "d12", title: "Support tier upgrade", company: "Vehement Capital", value: 27000, stage: "proposal", ownerId: "u6", createdAt: daysAgo(19), stageEnteredAt: daysAgo(5), contactName: "Walter White", probability: 50 },
];

export const MOCK_CLIENTS: Client[] = [
  { id: "cl1", name: "Rita Vasquez", companyName: "Northwind Labs", email: "rita@northwindlabs.com", phone: "+44 20 7946 0812", website: "northwindlabs.com", address: "18 Finsbury Circus, London EC2M 7EB", status: "active", ownerId: "u2", notes: "Enterprise account. Quarterly business review every January.", createdAt: daysAgo(220) },
  { id: "cl2", name: "Tom Ferris", companyName: "Contoso", email: "tom.ferris@contoso.com", phone: "+44 161 496 0148", website: "contoso.com", address: "2 St Peter's Square, Manchester M2 3AE", status: "active", ownerId: "u4", notes: "Renewal due each March. Prefers email over calls.", createdAt: daysAgo(180) },
  { id: "cl3", name: "Lena Ford", companyName: "Globex", email: "l.ford@globex.com", phone: "+44 131 496 0223", website: "globex.com", address: "45 George Street, Edinburgh EH2 2HT", status: "active", ownerId: "u4", notes: "Pilot expanded to two more regions.", createdAt: daysAgo(140) },
  { id: "cl4", name: "Pepper Potts", companyName: "Stark Industries", email: "billing@stark.com", phone: "+1 310 555 0134", website: "stark.com", address: "10880 Malibu Point, CA 90265", status: "active", ownerId: "u6", notes: "Pays on time, always. Largest account by revenue.", createdAt: daysAgo(300) },
  { id: "cl5", name: "Lucius Fox", companyName: "Wayne Enterprises", email: "ap@wayne.com", phone: "+1 212 555 0177", website: "wayne.com", address: "1007 Mountain Drive, Gotham", status: "active", ownerId: "u2", notes: "Marketing suite renewed for another year.", createdAt: daysAgo(260) },
  { id: "cl6", name: "Ada Wong", companyName: "Umbrella Co", email: "a.wong@umbrella.co", phone: "+44 121 496 0455", website: "umbrella.co", status: "active", ownerId: "u2", notes: "Platform migration in phases — phase 2 pending.", createdAt: daysAgo(95) },
  { id: "cl7", name: "Bill Lumbergh", companyName: "Initech", email: "bill@initech.com", phone: "+1 512 555 0198", website: "initech.com", status: "prospect", ownerId: "u5", notes: "SMB plan. Needs a follow-up demo.", createdAt: daysAgo(40) },
  { id: "cl8", name: "Gavin Belson", companyName: "Hooli", email: "gavin@hooli.com", website: "hooli.com", status: "archived", ownerId: "u6", notes: "Trial did not convert — revisit next year.", createdAt: daysAgo(150) },
];

export const MOCK_TASKS: Task[] = [
  { id: "t1", title: "Send Northwind proposal deck", description: "Include the enterprise pricing tier and case studies.", status: "in_progress", priority: "high", assigneeIds: ["u4", "u2"], assignedById: "u2", dueDate: daysAhead(0), dealId: "d1", clientId: "cl1", createdAt: daysAgo(3) },
  { id: "t2", title: "Follow up with Contoso", description: "Check in on the renewal timeline.", status: "todo", priority: "medium", assigneeIds: ["u4"], assignedById: "u4", dueDate: daysAhead(2), dealId: "d2", clientId: "cl2", createdAt: daysAgo(2) },
  { id: "t3", title: "Prepare Q3 pipeline review", status: "todo", priority: "urgent", assigneeIds: ["u4"], assignedById: "u2", dueDate: daysAgo(1), createdAt: daysAgo(5) },
  { id: "t4", title: "Update CRM records", description: "Clean up stale Globex contacts.", status: "done", priority: "low", assigneeIds: ["u4"], assignedById: "u4", dueDate: daysAgo(2), createdAt: daysAgo(6) },
  { id: "t5", title: "Design invoice template v2", status: "in_progress", priority: "medium", assigneeIds: ["u8"], assignedById: "u1", dueDate: daysAhead(4), projectId: "p2", createdAt: daysAgo(4) },
  { id: "t6", title: "QA the new dashboard", status: "todo", priority: "high", assigneeIds: ["u5"], assignedById: "u3", dueDate: daysAhead(1), projectId: "p1", createdAt: daysAgo(1) },
  { id: "t7", title: "Draft Cyberdyne contract", description: "Legal to review before sending.", status: "todo", priority: "high", assigneeIds: ["u4", "u3"], assignedById: "u2", dueDate: daysAhead(3), dealId: "d9", createdAt: daysAgo(1) },
  { id: "t8", title: "Onboard Noah Kim", status: "in_progress", priority: "medium", assigneeIds: ["u3"], assignedById: "u1", dueDate: daysAhead(5), createdAt: daysAgo(2) },
  { id: "t9", title: "Reconcile March invoices", status: "done", priority: "medium", assigneeIds: ["u3"], assignedById: "u1", dueDate: daysAgo(8), createdAt: daysAgo(12) },
  { id: "t10", title: "Book Globex demo call", status: "todo", priority: "medium", assigneeIds: ["u4"], assignedById: "u4", dueDate: daysAhead(1), dealId: "d3", clientId: "cl3", createdAt: daysAgo(1) },
  // Project-scoped work
  { id: "t11", title: "Build KPI card components", description: "Reusable cards with count-up + sparkline.", status: "done", priority: "high", assigneeIds: ["u5"], assignedById: "u3", dueDate: daysAgo(3), projectId: "p1", createdAt: daysAgo(10) },
  { id: "t12", title: "Wire pipeline chart to API", status: "in_progress", priority: "high", assigneeIds: ["u5"], assignedById: "u3", dueDate: daysAhead(2), projectId: "p1", createdAt: daysAgo(6) },
  { id: "t13", title: "Dark mode audit", description: "Check contrast across all dashboard widgets.", status: "todo", priority: "medium", assigneeIds: ["u8"], assignedById: "u3", dueDate: daysAhead(6), projectId: "p1", createdAt: daysAgo(2) },
  { id: "t14", title: "Line-item repeater UX", status: "in_progress", priority: "high", assigneeIds: ["u8"], assignedById: "u1", dueDate: daysAhead(3), projectId: "p2", createdAt: daysAgo(5) },
  { id: "t15", title: "Tax calculation rules", description: "Support multiple regional tax rates.", status: "todo", priority: "urgent", assigneeIds: ["u4"], assignedById: "u1", dueDate: daysAhead(1), projectId: "p2", createdAt: daysAgo(3) },
  { id: "t16", title: "Draft AE onboarding outline", status: "todo", priority: "medium", assigneeIds: ["u6"], assignedById: "u2", dueDate: daysAhead(8), projectId: "p3", createdAt: daysAgo(4) },
];

export const MOCK_PROJECTS: Project[] = [
  {
    id: "p1",
    name: "Q3 Dashboard Revamp",
    description: "Rebuild the analytics dashboard with the new design system.",
    status: "active",
    progress: 62,
    createdAt: daysAgo(30),
    dueDate: daysAhead(20),
    members: [
      { memberId: "u3", role: "lead" },
      { memberId: "u5", role: "contributor" },
      { memberId: "u8", role: "reviewer" },
    ],
  },
  {
    id: "p2",
    name: "Invoicing 2.0",
    description: "New invoice builder and branded PDF export.",
    status: "active",
    progress: 38,
    createdAt: daysAgo(18),
    dueDate: daysAhead(35),
    members: [
      { memberId: "u1", role: "lead" },
      { memberId: "u8", role: "contributor" },
      { memberId: "u4", role: "reviewer" },
    ],
  },
  {
    id: "p3",
    name: "Sales Playbook",
    description: "Document the end-to-end sales motion for new AEs.",
    status: "planning",
    progress: 12,
    createdAt: daysAgo(8),
    members: [
      { memberId: "u2", role: "lead" },
      { memberId: "u6", role: "contributor" },
    ],
  },
  {
    id: "p4",
    name: "Website Refresh",
    description: "Marketing site redesign for the new brand.",
    status: "completed",
    progress: 100,
    createdAt: daysAgo(90),
    dueDate: daysAgo(10),
    members: [
      { memberId: "u8", role: "lead" },
      { memberId: "u1", role: "reviewer" },
    ],
  },
];

export const MOCK_INVOICES: Invoice[] = [
  {
    id: "inv1", number: "INV-1042", clientName: "Stark Industries", clientEmail: "billing@stark.com",
    clientAddress: "10880 Malibu Point, CA", status: "paid", issuedAt: daysAgo(20), dueAt: daysAgo(5), taxRate: 8,
    lineItems: [
      { id: "l1", description: "Jibraeel.ai Enterprise — 40 seats", quantity: 40, unitPrice: 60 },
      { id: "l2", description: "Onboarding & migration", quantity: 1, unitPrice: 4000 },
    ],
  },
  {
    id: "inv2", number: "INV-1043", clientName: "Wayne Enterprises", clientEmail: "ap@wayne.com",
    status: "pending", issuedAt: daysAgo(8), dueAt: daysAhead(7), taxRate: 8,
    lineItems: [
      { id: "l1", description: "Marketing suite — annual", quantity: 1, unitPrice: 41000 },
    ],
  },
  {
    id: "inv3", number: "INV-1044", clientName: "Globex", clientEmail: "finance@globex.com",
    status: "overdue", issuedAt: daysAgo(45), dueAt: daysAgo(15), taxRate: 8,
    lineItems: [
      { id: "l1", description: "Pilot expansion", quantity: 1, unitPrice: 15500 },
    ],
  },
  {
    id: "inv4", number: "INV-1045", clientName: "Contoso", status: "draft", issuedAt: daysAgo(1), dueAt: daysAhead(29), taxRate: 8,
    lineItems: [
      { id: "l1", description: "Annual license — 30 seats", quantity: 30, unitPrice: 50 },
    ],
  },
  {
    id: "inv5", number: "INV-1046", clientName: "Umbrella Co", status: "pending", issuedAt: daysAgo(4), dueAt: daysAhead(11), taxRate: 8,
    lineItems: [
      { id: "l1", description: "Platform migration — phase 1", quantity: 1, unitPrice: 31000 },
    ],
  },
];

export const MOCK_ACTIVITIES: Activity[] = [
  { id: "a1", type: "deal_won", actorName: "Sarah Chen", message: "won the deal Marketing suite with Wayne Enterprises", createdAt: daysAgo(0) },
  { id: "a2", type: "task_completed", actorName: "Jordan Lee", message: "completed Update CRM records", createdAt: daysAgo(0) },
  { id: "a3", type: "invoice_paid", actorName: "Stark Industries", message: "paid invoice INV-1042", createdAt: daysAgo(0) },
  { id: "a4", type: "deal_moved", actorName: "Jordan Lee", message: "moved Cyberdyne to Negotiation", createdAt: daysAgo(1) },
  { id: "a5", type: "deal_created", actorName: "Priya Nair", message: "created Onboarding package for Massive Dynamic", createdAt: daysAgo(1) },
  { id: "a6", type: "member_joined", actorName: "Noah Kim", message: "was invited to the workspace", createdAt: daysAgo(2) },
  { id: "a7", type: "invoice_sent", actorName: "Alex Morgan", message: "sent invoice INV-1045 to Umbrella Co", createdAt: daysAgo(4) },
];

export const MOCK_NOTIFICATIONS: AppNotification[] = [
  { id: "n1", type: "deal", title: "Deal won", body: "Sarah closed Marketing suite (Wayne Enterprises) — $41,000.", createdAt: daysAgo(0), read: false, actorName: "Sarah Chen" },
  { id: "n2", type: "task", title: "Task due today", body: "Send Northwind proposal deck is due today.", createdAt: daysAgo(0), read: false, actorName: "Sarah Chen" },
  { id: "n3", type: "invoice", title: "Invoice paid", body: "Stark Industries paid INV-1042.", createdAt: daysAgo(0), read: false },
  { id: "n4", type: "project", title: "Comment on Q3 Dashboard Revamp", body: "Marcus left a comment on your task.", createdAt: daysAgo(1), read: true, actorName: "Marcus Bell" },
  { id: "n5", type: "team", title: "Invite pending", body: "Noah Kim hasn't accepted their invite yet.", createdAt: daysAgo(2), read: true },
  { id: "n6", type: "system", title: "Weekly digest ready", body: "Your pipeline summary for last week is available.", createdAt: daysAgo(3), read: true },
];

export const MOCK_COMMENTS: Comment[] = [
  { id: "c1", projectId: "p1", authorId: "u3", body: "Kicked off the revamp — designs are in Figma, review by Friday please.", createdAt: daysAgo(3) },
  { id: "c2", projectId: "p1", authorId: "u5", body: "QA environment is ready. I'll start testing once the API is wired.", createdAt: daysAgo(2) },
  { id: "c3", projectId: "p1", authorId: "u8", body: "Reviewed the layout — left a few notes on spacing in the doc.", createdAt: daysAgo(1) },
  { id: "c4", projectId: "p2", authorId: "u1", body: "Branded PDF export is the priority for this sprint.", createdAt: daysAgo(2) },
  { id: "c5", projectId: "p2", authorId: "u8", body: "Template v2 is 60% done, should be ready for review tomorrow.", createdAt: daysAgo(1) },
];

// ---------------------------------------------------------------------------
// Calendar events
// ---------------------------------------------------------------------------

/** Build an ISO timestamp for a day in the current month at a given hour. */
function atHour(dayOffset: number, hour: number, minute = 0) {
  const d = new Date(now);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Start-of-day ISO for all-day items. */
function allDayOn(dayOffset: number) {
  const d = new Date(now);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function attendee(id: string): EventAttendee {
  const m = MOCK_TEAM.find((t) => t.id === id);
  return { id, name: m?.name ?? "Unknown", avatarUrl: m?.avatarUrl };
}

export const MOCK_EVENTS: CalendarEvent[] = [
  // ---- meetings (this month) ----
  { id: "ev1", title: "Client call — Northwind Labs", type: "meeting", startTime: atHour(-4, 10), endTime: atHour(-4, 11), allDay: false, description: "Walk through the enterprise rollout timeline.", location: "https://meet.google.com/abc-defg-hij", attendees: [attendee("u2"), attendee("u4")], linkedDealId: "d1" },
  { id: "ev2", title: "Weekly pipeline review", type: "meeting", startTime: atHour(-2, 9, 30), endTime: atHour(-2, 10, 30), allDay: false, description: "Review every deal in Proposal and Negotiation.", location: "Boardroom A", attendees: [attendee("u1"), attendee("u2"), attendee("u4"), attendee("u6")] },
  { id: "ev3", title: "Contoso renewal discussion", type: "meeting", startTime: atHour(0, 14), endTime: atHour(0, 15), allDay: false, description: "Annual license renewal — pricing and seat count.", location: "https://zoom.us/j/9182736455", attendees: [attendee("u4")], linkedDealId: "d2" },
  { id: "ev4", title: "Design sync — Invoicing 2.0", type: "meeting", startTime: atHour(0, 16), endTime: atHour(0, 16, 45), allDay: false, description: "Review the branded PDF export mockups.", location: "https://meet.google.com/xyz-1234-abc", attendees: [attendee("u1"), attendee("u8")] },
  { id: "ev5", title: "Globex demo call", type: "meeting", startTime: atHour(1, 11), endTime: atHour(1, 12), allDay: false, description: "Product demo for the pilot expansion.", location: "https://meet.google.com/glo-bex-demo", attendees: [attendee("u4"), attendee("u5")], linkedDealId: "d3" },
  { id: "ev6", title: "1:1 — Jordan Lee", type: "meeting", startTime: atHour(1, 15), endTime: atHour(1, 15, 30), allDay: false, location: "Quiet room", attendees: [attendee("u2"), attendee("u4")] },
  { id: "ev7", title: "Cyberdyne contract walkthrough", type: "meeting", startTime: atHour(2, 13), endTime: atHour(2, 14), allDay: false, description: "Legal review before sending the contract.", location: "https://teams.microsoft.com/l/meetup-join/cyb", attendees: [attendee("u2"), attendee("u3"), attendee("u4")], linkedDealId: "d9" },
  { id: "ev8", title: "Umbrella Co — migration phase 2", type: "meeting", startTime: atHour(3, 10), endTime: atHour(3, 11, 30), allDay: false, description: "Scope the second migration phase.", location: "https://meet.google.com/umb-rell-aco", attendees: [attendee("u2"), attendee("u3")], linkedDealId: "d5" },
  { id: "ev9", title: "Sales standup", type: "meeting", startTime: atHour(4, 9), endTime: atHour(4, 9, 15), allDay: false, location: "Boardroom A", attendees: [attendee("u2"), attendee("u4"), attendee("u5"), attendee("u6")] },
  { id: "ev10", title: "Stark Industries QBR", type: "meeting", startTime: atHour(6, 14), endTime: atHour(6, 15, 30), allDay: false, description: "Quarterly business review with our largest account.", location: "10880 Malibu Point, CA", attendees: [attendee("u1"), attendee("u6")] },
  { id: "ev11", title: "Interview — Support engineer", type: "meeting", startTime: atHour(8, 11), endTime: atHour(8, 12), allDay: false, location: "https://meet.google.com/int-view-01", attendees: [attendee("u3")] },
  { id: "ev12", title: "Wayne Enterprises check-in", type: "meeting", startTime: atHour(10, 15), endTime: atHour(10, 16), allDay: false, description: "Post-renewal health check.", location: "https://zoom.us/j/5544332211", attendees: [attendee("u2")], linkedDealId: "d7" },

  // ---- task due dates (auto-generated, read-only) ----
  { id: "ev13", title: "Task: Prepare Q3 pipeline review due", type: "task_due", startTime: allDayOn(-1), allDay: true, description: "Overdue — needs attention.", linkedTaskId: "t3" },
  { id: "ev14", title: "Task: Send Northwind proposal deck due", type: "task_due", startTime: allDayOn(0), allDay: true, linkedTaskId: "t1" },
  { id: "ev15", title: "Task: QA the new dashboard due", type: "task_due", startTime: allDayOn(1), allDay: true, linkedTaskId: "t6" },
  { id: "ev16", title: "Task: Book Globex demo call due", type: "task_due", startTime: allDayOn(1), allDay: true, linkedTaskId: "t10" },
  { id: "ev17", title: "Task: Tax calculation rules due", type: "task_due", startTime: allDayOn(1), allDay: true, linkedTaskId: "t15" },
  { id: "ev18", title: "Task: Follow up with Contoso due", type: "task_due", startTime: allDayOn(2), allDay: true, linkedTaskId: "t2" },
  { id: "ev19", title: "Task: Wire pipeline chart to API due", type: "task_due", startTime: allDayOn(2), allDay: true, linkedTaskId: "t12" },
  { id: "ev20", title: "Task: Draft Cyberdyne contract due", type: "task_due", startTime: allDayOn(3), allDay: true, linkedTaskId: "t7" },
  { id: "ev21", title: "Task: Line-item repeater UX due", type: "task_due", startTime: allDayOn(3), allDay: true, linkedTaskId: "t14" },
  { id: "ev22", title: "Task: Design invoice template v2 due", type: "task_due", startTime: allDayOn(4), allDay: true, linkedTaskId: "t5" },
  { id: "ev23", title: "Task: Onboard Noah Kim due", type: "task_due", startTime: allDayOn(5), allDay: true, linkedTaskId: "t8" },
  { id: "ev24", title: "Task: Dark mode audit due", type: "task_due", startTime: allDayOn(6), allDay: true, linkedTaskId: "t13" },
  { id: "ev25", title: "Task: Draft AE onboarding outline due", type: "task_due", startTime: allDayOn(8), allDay: true, linkedTaskId: "t16" },

  // ---- invoice due dates (auto-generated, read-only) ----
  { id: "ev26", title: "Invoice INV-1044 due — Globex", type: "invoice_due", startTime: allDayOn(-15), allDay: true, description: "Overdue by two weeks.", linkedInvoiceId: "inv3" },
  { id: "ev27", title: "Invoice INV-1043 due — Wayne Enterprises", type: "invoice_due", startTime: allDayOn(7), allDay: true, linkedInvoiceId: "inv2" },
  { id: "ev28", title: "Invoice INV-1046 due — Umbrella Co", type: "invoice_due", startTime: allDayOn(11), allDay: true, linkedInvoiceId: "inv5" },
  { id: "ev29", title: "Invoice INV-1045 due — Contoso", type: "invoice_due", startTime: allDayOn(29), allDay: true, linkedInvoiceId: "inv4" },

  // ---- custom ----
  { id: "ev30", title: "Team offsite — planning day", type: "custom", startTime: allDayOn(14), allDay: true, description: "Full-day strategy session. Laptops optional.", location: "The Barn, Cotswolds", attendees: [attendee("u1"), attendee("u2"), attendee("u3")] },
  { id: "ev31", title: "Quarter close — finance cutoff", type: "custom", startTime: allDayOn(21), allDay: true, description: "All invoices must be issued by end of day.", attendees: [attendee("u1"), attendee("u3")] },

  // ---- next month ----
  { id: "ev32", title: "Massive Dynamic kickoff", type: "meeting", startTime: atHour(33, 10), endTime: atHour(33, 11), allDay: false, description: "Onboarding package kickoff call.", location: "https://meet.google.com/mas-dyn-kic", attendees: [attendee("u4")], linkedDealId: "d11" },
  { id: "ev33", title: "Monthly all-hands", type: "meeting", startTime: atHour(35, 16), endTime: atHour(35, 17), allDay: false, location: "Boardroom A", attendees: [attendee("u1"), attendee("u2"), attendee("u3")] },
  { id: "ev34", title: "Soylent Corp proposal review", type: "meeting", startTime: atHour(38, 13, 30), endTime: atHour(38, 14, 30), allDay: false, location: "https://zoom.us/j/1122334455", attendees: [attendee("u5")], linkedDealId: "d10" },
  { id: "ev35", title: "Product roadmap workshop", type: "custom", startTime: atHour(41, 9, 30), endTime: atHour(41, 12), allDay: false, description: "Prioritise the next two quarters.", location: "Boardroom B", attendees: [attendee("u1"), attendee("u3"), attendee("u8")] },
];

// Pipeline growth for the dashboard area chart (last 8 months)
export const PIPELINE_GROWTH = [
  { month: "Dec", value: 182000 },
  { month: "Jan", value: 205000 },
  { month: "Feb", value: 198000 },
  { month: "Mar", value: 241000 },
  { month: "Apr", value: 268000 },
  { month: "May", value: 259000 },
  { month: "Jun", value: 302000 },
  { month: "Jul", value: 338000 },
];
