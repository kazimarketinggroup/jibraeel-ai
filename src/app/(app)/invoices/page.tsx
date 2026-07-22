"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye, FileText, Mail, Pencil, Plus, ShieldAlert } from "lucide-react";
import { SendInvoiceDialog } from "@/components/invoices/send-invoice-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable } from "@/components/shared/data-table";
import { InvoiceStatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { InvoicePreview } from "@/components/invoices/invoice-preview";
import { useInvoices, useSetInvoiceStatus } from "@/hooks/use-invoices";
import { useRole } from "@/hooks/use-role";
import { invoiceTotal, type Invoice, type InvoiceStatus } from "@/lib/types";
import { formatCurrency, cn } from "@/lib/utils";
import { dateLabel } from "@/lib/format";
import { toast } from "sonner";

const summaryConfig: { status: InvoiceStatus; label: string; dot: string }[] = [
  { status: "paid", label: "Paid", dot: "bg-success" },
  { status: "pending", label: "Pending", dot: "bg-warning" },
  { status: "overdue", label: "Overdue", dot: "bg-danger" },
  { status: "draft", label: "Draft", dot: "bg-muted-foreground" },
];

export default function InvoicesPage() {
  const { isAdmin } = useRole();
  const { data: invoices, isLoading } = useInvoices();
  const setStatus = useSetInvoiceStatus();
  const [preview, setPreview] = useState<Invoice | null>(null);
  const [sendTarget, setSendTarget] = useState<Invoice | null>(null);

  const totals = useMemo(() => {
    const map: Record<InvoiceStatus, number> = { paid: 0, pending: 0, overdue: 0, draft: 0 };
    invoices?.forEach((i) => {
      map[i.status] += invoiceTotal(i);
    });
    return map;
  }, [invoices]);

  // Admin-only page. Employees shouldn't reach it (nav hides it), but guard anyway.
  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Invoices are admin-only"
        description="You don't have access to invoicing. Contact an admin if you need it."
      />
    );
  }

  const columns: ColumnDef<Invoice>[] = [
    {
      accessorKey: "number",
      header: "Invoice",
      cell: ({ row }) => <span className="font-medium">{row.original.number}</span>,
    },
    { accessorKey: "clientName", header: "Client" },
    {
      id: "total",
      header: "Total",
      accessorFn: (r) => invoiceTotal(r),
      cell: ({ row }) => (
        <span className="font-medium tabular-nums">{formatCurrency(invoiceTotal(row.original))}</span>
      ),
    },
    {
      accessorKey: "dueAt",
      header: "Due",
      cell: ({ row }) => <span className="text-muted-foreground">{dateLabel(row.original.dueAt)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <InvoiceStatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setPreview(row.original)}
            aria-label="Quick view"
            title="Quick view"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setSendTarget(row.original)}
            aria-label="Send invoice"
            title={row.original.sentAt ? "Resend invoice" : "Send invoice"}
          >
            <Mail className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" asChild aria-label="Edit invoice" title="Edit">
            <Link href={`/invoices/${row.original.id}/edit`}>
              <Pencil className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        subtitle="Create, send, and track your invoices."
        action={
          <Button asChild>
            <Link href="/invoices/new">
              <Plus className="h-4 w-4" /> New invoice
            </Link>
          </Button>
        }
      />

      {/* summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryConfig.map((s) => (
          <Card key={s.status} className="p-5">
            <div className="flex items-center gap-2">
              <span className={cn("h-2 w-2 rounded-full", s.dot)} />
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">{formatCurrency(totals[s.status])}</p>
          </Card>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-80" />
      ) : invoices && invoices.length > 0 ? (
        <DataTable columns={columns} data={invoices} onRowClick={(inv) => setPreview(inv)} />
      ) : (
        <EmptyState
          icon={FileText}
          title="No invoices yet"
          description="Create your first invoice to start getting paid."
          action={
            <Button asChild>
              <Link href="/invoices/new">
                <Plus className="h-4 w-4" /> New invoice
              </Link>
            </Button>
          }
        />
      )}

      {/* quick view drawer */}
      <Sheet open={!!preview} onOpenChange={(v) => !v && setPreview(null)}>
        <SheetContent className="overflow-y-auto sm:max-w-xl">
          {preview && (
            <div className="p-6">
              <div className="mb-4 flex flex-wrap items-center gap-2 pr-8">
                <InvoiceStatusBadge status={preview.status} />
                <div className="ml-auto flex gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/invoices/${preview.id}/edit`}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setSendTarget(preview)}>
                    <Mail className="h-3.5 w-3.5" /> {preview.sentAt ? "Resend" : "Send"}
                  </Button>
                  {preview.status !== "paid" && (
                    <Button
                      size="sm"
                      onClick={() =>
                        setStatus.mutate(
                          { id: preview.id, status: "paid" },
                          { onSuccess: () => toast.success("Marked as paid") }
                        )
                      }
                    >
                      Mark as paid
                    </Button>
                  )}
                </div>
              </div>
              <InvoicePreview data={preview} />
            </div>
          )}
        </SheetContent>
      </Sheet>

      <SendInvoiceDialog
        invoice={sendTarget}
        open={!!sendTarget}
        onOpenChange={(v) => !v && setSendTarget(null)}
      />
    </div>
  );
}
