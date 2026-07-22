"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { InvoicePreview } from "./invoice-preview";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Invoice, InvoiceLineItem } from "@/lib/types";
import { useCreateInvoice, useUpdateInvoice } from "@/hooks/use-invoices";
import { useClients } from "@/hooks/use-clients";
/** Temporary id for a row that hasn't been saved yet — used as a React key. */
function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function newItem(): InvoiceLineItem {
  return { id: uid("li"), description: "", quantity: 1, unitPrice: 0 };
}

export function InvoiceBuilder({ invoice }: { invoice?: Invoice }) {
  const router = useRouter();
  const create = useCreateInvoice();
  const update = useUpdateInvoice();
  const { data: clients } = useClients();
  const editing = !!invoice;
  const [confirmSend, setConfirmSend] = useState(false);

  const today = invoice?.issuedAt ?? new Date().toISOString();
  const in30 = invoice?.dueAt ?? new Date(Date.now() + 30 * 86400000).toISOString();

  const [clientId, setClientId] = useState<string | undefined>(invoice?.clientId);
  const [clientName, setClientName] = useState(invoice?.clientName ?? "");
  const [clientEmail, setClientEmail] = useState(invoice?.clientEmail ?? "");
  const [clientAddress, setClientAddress] = useState(invoice?.clientAddress ?? "");
  const [taxRate, setTaxRate] = useState(invoice?.taxRate ?? 8);
  const [notes, setNotes] = useState(invoice?.notes ?? "");
  const [items, setItems] = useState<InvoiceLineItem[]>(
    invoice?.lineItems.length ? invoice.lineItems : [newItem()]
  );

  /** Picking a client fills the billing details for you. */
  function selectClient(id: string) {
    const c = clients?.find((x) => x.id === id);
    if (!c) return;
    setClientId(c.id);
    setClientName(c.companyName);
    setClientEmail(c.email);
    setClientAddress(c.address ?? "");
  }

  function updateItem(id: string, patch: Partial<InvoiceLineItem>) {
    setItems((its) => its.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  const previewData = {
    number: invoice?.number ?? "INV-DRAFT",
    clientName,
    clientEmail,
    clientAddress,
    issuedAt: today,
    dueAt: in30,
    lineItems: items,
    taxRate,
    notes,
  };

  function save(status: "draft" | "pending") {
    const payload = {
      clientId,
      clientName: clientName || "Untitled client",
      clientEmail,
      clientAddress,
      status,
      issuedAt: today,
      dueAt: in30,
      lineItems: items,
      taxRate,
      notes,
    };

    if (editing && invoice) {
      update.mutate(
        { id: invoice.id, patch: payload },
        {
          onSuccess: () => {
            toast.success("Invoice updated");
            router.push("/invoices");
          },
        }
      );
      return;
    }

    create.mutate(payload, {
      onSuccess: () => {
        toast.success(status === "draft" ? "Invoice saved as draft" : "Invoice created");
        router.push("/invoices");
      },
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* form */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Client</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Select a client</Label>
              <Select value={clientId ?? ""} onValueChange={selectClient}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose from your clients…" />
                </SelectTrigger>
                <SelectContent>
                  {(clients ?? [])
                    .filter((c) => c.status !== "archived")
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.companyName} — {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Picking a client fills in the details below. You can still edit them.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cn">Name</Label>
              <Input id="cn" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Acme Inc." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ce">Email</Label>
                <Input id="ce" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="ap@acme.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ca">Address</Label>
                <Input id="ca" value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} placeholder="123 Main St" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Line items</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setItems((it) => [...it, newItem()])}>
              <Plus className="h-3.5 w-3.5" /> Add row
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-end gap-2">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Description</Label>
                  <Input
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    placeholder="Service or product"
                  />
                </div>
                <div className="w-16 space-y-1">
                  <Label className="text-xs">Qty</Label>
                  <Input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) })}
                  />
                </div>
                <div className="w-24 space-y-1">
                  <Label className="text-xs">Price</Label>
                  <Input
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) => updateItem(item.id, { unitPrice: Number(e.target.value) })}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setItems((it) => (it.length > 1 ? it.filter((x) => x.id !== item.id) : it))}
                  aria-label="Remove row"
                  className="text-muted-foreground"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <div className="grid grid-cols-2 gap-3 border-t pt-4">
              <div className="space-y-1.5">
                <Label htmlFor="tax">Tax rate (%)</Label>
                <Input id="tax" type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Payment terms, thank-you note…" />
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          {editing ? (
            <>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => router.push("/invoices")}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={() => save(invoice!.status === "draft" ? "draft" : "pending")}
                disabled={update.isPending}
              >
                Save changes
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => save("draft")}
                disabled={create.isPending}
              >
                Save draft
              </Button>
              <Button
                className="flex-1"
                onClick={() => setConfirmSend(true)}
                disabled={create.isPending}
              >
                <Send className="h-4 w-4" /> Create & send
              </Button>
            </>
          )}
        </div>
      </div>

      {/* live preview */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 text-sm font-medium text-muted-foreground">Live preview</p>
        <InvoicePreview data={previewData} />
      </div>

      <ConfirmDialog
        open={confirmSend}
        onOpenChange={setConfirmSend}
        title="Send this invoice?"
        description={`${clientName || "The client"} will receive this invoice by email.`}
        confirmLabel="Send invoice"
        destructive={false}
        onConfirm={() => save("pending")}
      />
    </div>
  );
}
