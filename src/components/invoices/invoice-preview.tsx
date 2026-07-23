"use client";

import { useCompanyStore } from "@/store/company-store";
import type { Invoice, InvoiceLineItem } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";

interface PreviewData {
  number: string;
  clientName: string;
  clientEmail?: string;
  clientAddress?: string;
  issuedAt: string;
  dueAt: string;
  lineItems: InvoiceLineItem[];
  taxRate: number;
  notes?: string;
}

export function InvoicePreview({ data }: { data: PreviewData | Invoice }) {
  const company = useCompanyStore();
  const subtotal = data.lineItems.reduce((s, li) => s + li.quantity * li.unitPrice, 0);
  const tax = subtotal * (data.taxRate / 100);
  const total = subtotal + tax;

  return (
    <div className="rounded-2xl border bg-white p-8 text-neutral-900 shadow-soft dark:bg-neutral-50">
      {/* header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {/* The invoice carries the customer's OWN brand, never Jibraeel's.
              With an uploaded logo we show it; without one, the company name
              stands in for the mark rather than a placeholder logo. */}
          {company.logoDataUrl && (
            <img src={company.logoDataUrl} alt="" className="h-10 w-10 rounded-lg object-contain" />
          )}
          <div>
            <p className="font-semibold">{company.name || "Your company"}</p>
            {company.industry && <p className="text-xs text-neutral-500">{company.industry}</p>}
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold tracking-tight">INVOICE</p>
          <p className="text-sm text-neutral-500">{data.number}</p>
        </div>
      </div>

      {/* meta */}
      <div className="mt-8 grid grid-cols-2 gap-6 text-sm">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-neutral-400">Bill to</p>
          <p className="font-medium">{data.clientName || "Client name"}</p>
          {data.clientEmail && <p className="text-neutral-500">{data.clientEmail}</p>}
          {data.clientAddress && <p className="text-neutral-500">{data.clientAddress}</p>}
        </div>
        <div className="text-right">
          <div className="mb-1">
            <span className="text-xs text-neutral-400">Issued </span>
            <span>{dateLabel(data.issuedAt)}</span>
          </div>
          <div>
            <span className="text-xs text-neutral-400">Due </span>
            <span>{dateLabel(data.dueAt)}</span>
          </div>
        </div>
      </div>

      {/* line items */}
      <table className="mt-8 w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-400">
            <th className="pb-2">Description</th>
            <th className="pb-2 text-right">Qty</th>
            <th className="pb-2 text-right">Price</th>
            <th className="pb-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {data.lineItems.map((li) => (
            <tr key={li.id} className="border-b border-neutral-100">
              <td className="py-2.5">{li.description || "—"}</td>
              <td className="py-2.5 text-right tabular-nums">{li.quantity}</td>
              <td className="py-2.5 text-right tabular-nums">{formatCurrency(li.unitPrice)}</td>
              <td className="py-2.5 text-right font-medium tabular-nums">
                {formatCurrency(li.quantity * li.unitPrice)}
              </td>
            </tr>
          ))}
          {data.lineItems.length === 0 && (
            <tr>
              <td colSpan={4} className="py-6 text-center text-neutral-400">
                Add a line item to see it here.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* totals */}
      <div className="mt-6 flex justify-end">
        <div className="w-56 space-y-2 text-sm">
          <div className="flex justify-between text-neutral-500">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between text-neutral-500">
            <span>Tax ({data.taxRate}%)</span>
            <span className="tabular-nums">{formatCurrency(tax)}</span>
          </div>
          <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-bold">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>

      {data.notes && (
        <div className="mt-8 border-t border-neutral-100 pt-4 text-xs text-neutral-500">
          <p className="mb-1 font-medium text-neutral-600">Notes</p>
          {data.notes}
        </div>
      )}
    </div>
  );
}
