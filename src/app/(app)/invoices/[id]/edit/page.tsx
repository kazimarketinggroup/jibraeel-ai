"use client";

import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { InvoiceBuilder } from "@/components/invoices/invoice-builder";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInvoice } from "@/hooks/use-invoices";
import { useRole } from "@/hooks/use-role";

export default function EditInvoicePage({ params }: { params: { id: string } }) {
  const { isAdmin } = useRole();
  const { data: invoice, isLoading } = useInvoice(params.id);

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Invoices are admin-only"
        description="You don't have access to invoicing."
      />
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-96" />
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
        <Link href={`/invoices/${invoice.id}`}>
          <ArrowLeft className="h-4 w-4" /> {invoice.number}
        </Link>
      </Button>
      <PageHeader
        title={`Edit ${invoice.number}`}
        subtitle="Update the details — the preview refreshes as you type."
      />
      <InvoiceBuilder invoice={invoice} />
    </div>
  );
}
