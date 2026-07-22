"use client";

import { useEffect, useState } from "react";
import { Mail, Send } from "lucide-react";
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
import { useSendInvoice } from "@/hooks/use-invoices";
import { useCompanyStore } from "@/store/company-store";
import { invoiceTotal, type Invoice } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";

/**
 * Email an invoice to the client. Available any time — for drafts, unpaid
 * invoices, or as a reminder on something already sent.
 */
export function SendInvoiceDialog({
  invoice,
  open,
  onOpenChange,
}: {
  invoice: Invoice | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const company = useCompanyStore();
  const send = useSendInvoice();

  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !invoice) return;
    const total = formatCurrency(invoiceTotal(invoice));
    setTo(invoice.clientEmail ?? "");
    setCc("");
    setError("");
    setSubject(`Invoice ${invoice.number} from ${company.name}`);
    setMessage(
      `Hi ${invoice.clientName},\n\n` +
        `Please find invoice ${invoice.number} for ${total}, due ${dateLabel(invoice.dueAt)}.\n\n` +
        `Let us know if you have any questions.\n\n` +
        `Thanks,\n${company.name}`
    );
  }, [open, invoice, company.name]);

  if (!invoice) return null;

  const alreadySent = !!invoice.sentAt;

  function submit() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) {
      setError("Enter a valid email address");
      return;
    }
    setError("");
    send.mutate(
      { id: invoice!.id, to, cc: cc || undefined, subject, message },
      {
        onSuccess: () => {
          toast.success(`Invoice ${invoice!.number} sent to ${to}`);
          onOpenChange(false);
        },
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            {alreadySent ? "Resend invoice" : "Send invoice"}
          </DialogTitle>
          <DialogDescription>
            {alreadySent
              ? `Last sent ${dateLabel(invoice.sentAt!)}. Send it again as a reminder.`
              : `Email ${invoice.number} to your client.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl border bg-secondary/40 p-3.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{invoice.number}</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(invoiceTotal(invoice))}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {invoice.clientName} · due {dateLabel(invoice.dueAt)}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-to">To</Label>
            <Input
              id="inv-to"
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="billing@client.com"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-cc">
              CC <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="inv-cc"
              value={cc}
              onChange={(e) => setCc(e.target.value)}
              placeholder="accounts@yourcompany.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-subject">Subject</Label>
            <Input id="inv-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-msg">Message</Label>
            <Textarea
              id="inv-msg"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[150px]"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            The invoice PDF is attached automatically.
          </p>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={send.isPending}>
            <Send className="h-4 w-4" />
            {alreadySent ? "Resend" : "Send invoice"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
