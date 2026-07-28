"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CreditCard } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useInvoices } from "@/hooks/use-invoices";
import { invoiceTotal } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";

export default function PaymentsPage() {
  const { data: invoices, isLoading } = useInvoices();

  // Payments are the paid invoices, most recent first.
  const paid = useMemo(
    () =>
      (invoices ?? [])
        .filter((i) => i.status === "paid")
        .sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime()),
    [invoices]
  );

  const total = useMemo(() => paid.reduce((s, i) => s + invoiceTotal(i), 0), [paid]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        subtitle="Every invoice that's been paid, reconciled from your billing."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Total received" value={formatCurrency(total)} />
        <SummaryTile label="Payments" value={String(paid.length)} />
        <SummaryTile
          label="Average payment"
          value={formatCurrency(paid.length ? total / paid.length : 0)}
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-72" />
      ) : paid.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={CreditCard}
              title="No payments yet"
              description="When an invoice is marked paid, it shows up here as a received payment."
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {paid.map((inv) => (
                  <tr key={inv.id} className="border-b last:border-0 hover:bg-accent/30">
                    <td className="px-4 py-3">
                      <Link href={`/invoices/${inv.id}`} className="font-medium hover:underline">
                        {inv.number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{inv.clientName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{dateLabel(inv.issuedAt)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(invoiceTotal(inv))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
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
