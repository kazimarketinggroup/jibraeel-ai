"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { InvoiceBuilder } from "@/components/invoices/invoice-builder";
import { Button } from "@/components/ui/button";
import { useRole } from "@/hooks/use-role";
import { EmptyState } from "@/components/shared/empty-state";
import { ShieldAlert } from "lucide-react";

export default function NewInvoicePage() {
  const { isAdmin } = useRole();
  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Invoices are admin-only"
        description="You don't have access to invoicing."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/invoices">
          <ArrowLeft className="h-4 w-4" /> Invoices
        </Link>
      </Button>
      <PageHeader title="New invoice" subtitle="Build it on the left, preview it live on the right." />
      <InvoiceBuilder />
    </div>
  );
}
