"use client";

import Link from "next/link";
import { ArrowLeft, Check, Download, Mail, Pencil, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { SendInvoiceDialog } from "@/components/invoices/send-invoice-dialog";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { InvoicePreview } from "@/components/invoices/invoice-preview";
import { InvoiceStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { useInvoice, useSetInvoiceStatus } from "@/hooks/use-invoices";
import { useRole } from "@/hooks/use-role";

export default function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const { isAdmin } = useRole();
  const { data: invoice, isLoading } = useInvoice(params.id);
  const setStatus = useSetInvoiceStatus();
  const [sendOpen, setSendOpen] = useState(false);

  if (!isAdmin) {
    return <EmptyState icon={ShieldAlert} title="Invoices are admin-only" description="You don't have access to invoicing." />;
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mx-auto h-[600px] max-w-2xl" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" asChild>
          <Link href="/invoices">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        </Button>
        <p className="text-muted-foreground">Invoice not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/invoices">
          <ArrowLeft className="h-4 w-4" /> Invoices
        </Link>
      </Button>

      <PageHeader
        title={invoice.number}
        subtitle={invoice.clientName}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <InvoiceStatusBadge status={invoice.status} />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/invoices/${invoice.id}/edit`}>
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSendOpen(true)}>
              <Mail className="h-3.5 w-3.5" /> {invoice.sentAt ? "Resend" : "Send"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => toast.success("Download started")}>
              <Download className="h-3.5 w-3.5" /> PDF
            </Button>
            {invoice.status !== "paid" && (
              <Button
                size="sm"
                onClick={() =>
                  setStatus.mutate(
                    { id: invoice.id, status: "paid" },
                    { onSuccess: () => toast.success("Marked as paid") }
                  )
                }
              >
                <Check className="h-3.5 w-3.5" /> Mark paid
              </Button>
            )}
          </div>
        }
      />

      <div className="mx-auto max-w-2xl">
        <InvoicePreview data={invoice} />
      </div>

      <SendInvoiceDialog invoice={invoice} open={sendOpen} onOpenChange={setSendOpen} />
    </div>
  );
}
