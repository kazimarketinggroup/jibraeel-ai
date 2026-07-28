"use client";

import { useState } from "react";
import { Plus, Ticket as TicketIcon, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RequireRole } from "@/components/shared/require-role";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useTickets,
  useCreateTicket,
  useUpdateTicket,
  useDeleteTicket,
} from "@/hooks/use-tickets";
import { useRole } from "@/hooks/use-role";
import type { Ticket, TicketPriority, TicketStatus } from "@/lib/types";
import { dateLabel } from "@/lib/format";

const STATUS: Record<TicketStatus, { label: string; variant: "info" | "warning" | "success" | "muted" }> = {
  open: { label: "Open", variant: "info" },
  pending: { label: "Pending", variant: "warning" },
  resolved: { label: "Resolved", variant: "success" },
  closed: { label: "Closed", variant: "muted" },
};
const PRIORITY: Record<TicketPriority, { label: string; variant: "muted" | "info" | "warning" | "danger" }> = {
  low: { label: "Low", variant: "muted" },
  medium: { label: "Medium", variant: "info" },
  high: { label: "High", variant: "warning" },
  urgent: { label: "Urgent", variant: "danger" },
};

export default function TicketsPage() {
  const { isAdmin } = useRole();
  const { data: tickets, isLoading } = useTickets();
  const create = useCreateTicket();
  const update = useUpdateTicket();
  const del = useDeleteTicket();

  const [creating, setCreating] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Ticket | null>(null);

  const open = (tickets ?? []).filter((t) => t.status === "open" || t.status === "pending").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tickets"
        subtitle="Open a support ticket and track it to resolution."
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New ticket
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryTile label="All tickets" value={String(tickets?.length ?? 0)} />
        <SummaryTile label="Open" value={String(open)} />
        <SummaryTile
          label="Resolved"
          value={String((tickets ?? []).filter((t) => t.status === "resolved").length)}
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-72" />
      ) : !tickets || tickets.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={TicketIcon}
              title="No tickets yet"
              description="Open a ticket when you need help — the team will pick it up here."
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Opened</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id} className="group border-b last:border-0 hover:bg-accent/30">
                    <td className="px-4 py-3">
                      <p className="font-medium">{t.subject}</p>
                      {t.body && <p className="truncate text-xs text-muted-foreground">{t.body}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={PRIORITY[t.priority].variant}>{PRIORITY[t.priority].label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {/* Admins can move a ticket through its lifecycle inline. */}
                      <RequireRole
                        allow={["admin"]}
                        fallback={<Badge variant={STATUS[t.status].variant}>{STATUS[t.status].label}</Badge>}
                      >
                        <Select
                          value={t.status}
                          onValueChange={(v) =>
                            update.mutate(
                              { id: t.id, patch: { status: v as TicketStatus } },
                              { onSuccess: () => toast.success("Ticket updated") }
                            )
                          }
                        >
                          <SelectTrigger className="h-8 w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                          </SelectContent>
                        </Select>
                      </RequireRole>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{dateLabel(t.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <RequireRole allow={["admin"]}>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="opacity-0 transition-opacity group-hover:opacity-100"
                          onClick={() => setRemoveTarget(t)}
                          aria-label="Delete ticket"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-danger" />
                        </Button>
                      </RequireRole>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {creating && (
        <TicketDialog
          onClose={() => setCreating(false)}
          onSave={(values) =>
            create.mutate(values, {
              onSuccess: () => {
                toast.success("Ticket opened");
                setCreating(false);
              },
            })
          }
          busy={create.isPending}
        />
      )}

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(v) => !v && setRemoveTarget(null)}
        title="Delete ticket?"
        description={`"${removeTarget?.subject}" will be permanently removed.`}
        confirmLabel="Delete"
        onConfirm={() =>
          removeTarget &&
          del.mutate(removeTarget.id, { onSuccess: () => toast.success("Ticket deleted") })
        }
      />
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{value}</p>
    </Card>
  );
}

function TicketDialog({
  onClose,
  onSave,
  busy,
}: {
  onClose: () => void;
  onSave: (v: { subject: string; body?: string; priority: TicketPriority }) => void;
  busy: boolean;
}) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("medium");

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New ticket</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="t-subject">Subject</Label>
            <Input
              id="t-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Can't send an invoice"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="t-body">Details</Label>
            <Textarea
              id="t-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="What's happening?"
              rows={4}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as TicketPriority)}>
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
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={busy || subject.trim().length < 1}
            onClick={() =>
              onSave({ subject: subject.trim(), body: body.trim() || undefined, priority })
            }
          >
            Open ticket
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
