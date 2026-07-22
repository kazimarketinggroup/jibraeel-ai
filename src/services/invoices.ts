import type { Invoice, InvoiceStatus } from "@/lib/types";
import { nullify, supabase, unwrap } from "./db";
import { toInvoice } from "./mappers";

const SELECT = "*, invoice_line_items(*)";

export async function getInvoices(): Promise<Invoice[]> {
  const rows = unwrap(
    await supabase.from("invoices").select(SELECT).order("issued_at", { ascending: false })
  );
  return rows.map(toInvoice);
}

export async function getInvoice(id: string): Promise<Invoice | undefined> {
  const { data, error } = await supabase.from("invoices").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toInvoice(data) : undefined;
}

export type CreateInvoiceInput = Omit<Invoice, "id" | "number"> & { number?: string };

export async function createInvoice(input: CreateInvoiceInput): Promise<Invoice> {
  const { data: userRes } = await supabase.auth.getUser();

  // Leaving `number` out lets the database assign the next one for this org.
  const row = unwrap(
    await supabase
      .from("invoices")
      .insert(
        nullify({
          ...(input.number ? { number: input.number } : {}),
          client_id: input.clientId,
          client_name: input.clientName,
          client_email: input.clientEmail,
          client_address: input.clientAddress,
          status: input.status,
          issued_at: input.issuedAt,
          due_at: input.dueAt,
          tax_rate: input.taxRate,
          notes: input.notes,
          created_by: userRes.user?.id ?? null,
        })
      )
      .select("*")
      .single()
  );

  await replaceLineItems(row.id, input.lineItems);
  return (await getInvoice(row.id))!;
}

export async function updateInvoice(
  id: string,
  patch: Partial<Invoice>
): Promise<Invoice> {
  const columns = nullify({
    ...(patch.clientId !== undefined && { client_id: patch.clientId }),
    ...(patch.clientName !== undefined && { client_name: patch.clientName }),
    ...(patch.clientEmail !== undefined && { client_email: patch.clientEmail }),
    ...(patch.clientAddress !== undefined && { client_address: patch.clientAddress }),
    ...(patch.status !== undefined && { status: patch.status }),
    ...(patch.issuedAt !== undefined && { issued_at: patch.issuedAt }),
    ...(patch.dueAt !== undefined && { due_at: patch.dueAt }),
    ...(patch.taxRate !== undefined && { tax_rate: patch.taxRate }),
    ...(patch.notes !== undefined && { notes: patch.notes }),
    ...(patch.sentAt !== undefined && { sent_at: patch.sentAt }),
  });

  if (Object.keys(columns).length > 0) {
    const { error } = await supabase.from("invoices").update(columns).eq("id", id);
    if (error) throw new Error(error.message);
  }

  if (patch.lineItems) {
    await replaceLineItems(id, patch.lineItems);
  }

  return (await getInvoice(id))!;
}

export async function setInvoiceStatus(
  id: string,
  status: InvoiceStatus
): Promise<Invoice> {
  return updateInvoice(id, { status });
}

export interface SendInvoiceInput {
  id: string;
  to: string;
  subject: string;
  message: string;
  cc?: string;
}

/**
 * Records that the invoice was sent and moves a draft into pending. Actual
 * delivery belongs in an Edge Function with a mail provider — this keeps the
 * state correct in the meantime.
 */
export async function sendInvoice(input: SendInvoiceInput): Promise<Invoice> {
  const current = await getInvoice(input.id);
  if (!current) throw new Error("Invoice not found");

  return updateInvoice(input.id, {
    sentAt: new Date().toISOString(),
    clientEmail: input.to,
    status: current.status === "draft" ? "pending" : current.status,
  });
}

export async function deleteInvoice(id: string): Promise<void> {
  const { error } = await supabase.from("invoices").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Line items are small and always edited as a set — replace wholesale. */
async function replaceLineItems(
  invoiceId: string,
  items: Invoice["lineItems"]
): Promise<void> {
  const { error: delError } = await supabase
    .from("invoice_line_items")
    .delete()
    .eq("invoice_id", invoiceId);
  if (delError) throw new Error(delError.message);

  if (!items.length) return;

  const { error } = await supabase.from("invoice_line_items").insert(
    items.map((li, i) => ({
      invoice_id: invoiceId,
      description: li.description,
      quantity: li.quantity,
      unit_price: li.unitPrice,
      sort_order: i,
    }))
  );
  if (error) throw new Error(error.message);
}
