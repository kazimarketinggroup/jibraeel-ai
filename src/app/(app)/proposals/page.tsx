"use client";

import { useState } from "react";
import { FileSignature, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
  useProposals,
  useCreateProposal,
  useUpdateProposal,
  useDeleteProposal,
} from "@/hooks/use-proposals";
import { useClients } from "@/hooks/use-clients";
import type { Proposal, ProposalStatus } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";

const STATUS: Record<ProposalStatus, { label: string; variant: "muted" | "info" | "success" | "danger" }> = {
  draft: { label: "Draft", variant: "muted" },
  sent: { label: "Sent", variant: "info" },
  accepted: { label: "Accepted", variant: "success" },
  declined: { label: "Declined", variant: "danger" },
};

export default function ProposalsPage() {
  const { data: proposals, isLoading } = useProposals();
  const create = useCreateProposal();
  const update = useUpdateProposal();
  const del = useDeleteProposal();

  const [editing, setEditing] = useState<Proposal | null | undefined>(undefined);
  const [removeTarget, setRemoveTarget] = useState<Proposal | null>(null);

  const totalValue = (proposals ?? []).reduce((s, p) => s + p.amount, 0);
  const accepted = (proposals ?? []).filter((p) => p.status === "accepted").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Proposals"
        subtitle="Draft, send and track proposals before they become deals."
        action={
          <Button onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4" /> New proposal
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Proposals" value={String(proposals?.length ?? 0)} />
        <SummaryTile label="Total value" value={formatCurrency(totalValue)} />
        <SummaryTile label="Accepted" value={String(accepted)} />
      </div>

      {isLoading ? (
        <Skeleton className="h-72" />
      ) : !proposals || proposals.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={FileSignature}
              title="No proposals yet"
              description="Create a proposal to pitch work to a client, then track whether it lands."
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Proposal</th>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {proposals.map((p) => (
                  <tr key={p.id} className="group border-b last:border-0 hover:bg-accent/30">
                    <td className="px-4 py-3 font-medium">{p.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.clientName ?? "—"}</td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS[p.status].variant}>{STATUS[p.status].label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{dateLabel(p.updatedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <Button variant="ghost" size="icon-sm" onClick={() => setEditing(p)} aria-label="Edit">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setRemoveTarget(p)}
                          aria-label="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-danger" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {editing !== undefined && (
        <ProposalDialog
          key={editing?.id ?? "new"}
          proposal={editing}
          onClose={() => setEditing(undefined)}
          onSave={(values) => {
            if (editing) {
              update.mutate(
                { id: editing.id, patch: values },
                {
                  onSuccess: () => {
                    toast.success("Proposal updated");
                    setEditing(undefined);
                  },
                }
              );
            } else {
              create.mutate(values, {
                onSuccess: () => {
                  toast.success("Proposal created");
                  setEditing(undefined);
                },
              });
            }
          }}
          busy={create.isPending || update.isPending}
        />
      )}

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(v) => !v && setRemoveTarget(null)}
        title="Delete proposal?"
        description={`"${removeTarget?.title}" will be permanently removed.`}
        confirmLabel="Delete"
        onConfirm={() =>
          removeTarget &&
          del.mutate(removeTarget.id, { onSuccess: () => toast.success("Proposal deleted") })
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

function ProposalDialog({
  proposal,
  onClose,
  onSave,
  busy,
}: {
  proposal: Proposal | null;
  onClose: () => void;
  onSave: (v: {
    title: string;
    clientId?: string;
    clientName?: string;
    amount: number;
    status: ProposalStatus;
    notes?: string;
  }) => void;
  busy: boolean;
}) {
  const { data: clients } = useClients();
  const [title, setTitle] = useState(proposal?.title ?? "");
  const [clientId, setClientId] = useState<string>(proposal?.clientId ?? "none");
  const [amount, setAmount] = useState(String(proposal?.amount ?? ""));
  const [status, setStatus] = useState<ProposalStatus>(proposal?.status ?? "draft");
  const [notes, setNotes] = useState(proposal?.notes ?? "");

  function submit() {
    const client = clients?.find((c) => c.id === clientId);
    onSave({
      title: title.trim(),
      clientId: clientId === "none" ? undefined : clientId,
      clientName: client?.companyName,
      amount: Number(amount) || 0,
      status,
      notes: notes.trim() || undefined,
    });
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{proposal ? "Edit proposal" : "New proposal"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="p-title">Title</Label>
            <Input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Website redesign" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Client</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No client</SelectItem>
                  {(clients ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-amount">Amount ($)</Label>
              <Input
                id="p-amount"
                type="number"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5000"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as ProposalStatus)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="declined">Declined</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-notes">Notes</Label>
            <Textarea id="p-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={busy || title.trim().length < 1} onClick={submit}>
            {proposal ? "Save changes" : "Create proposal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
