import type { Ticket } from "@/lib/types";
import { currentUserId, nullify, supabase, unwrap } from "./db";
import { toTicket } from "./mappers";

const SELECT = "*";

export async function getTickets(): Promise<Ticket[]> {
  const rows = unwrap(
    await supabase.from("tickets").select(SELECT).order("created_at", { ascending: false })
  );
  return rows.map(toTicket);
}

export type CreateTicketInput = {
  subject: string;
  body?: string;
  priority?: Ticket["priority"];
};

export async function createTicket(input: CreateTicketInput): Promise<Ticket> {
  const row = unwrap(
    await supabase
      .from("tickets")
      .insert(
        nullify({
          subject: input.subject,
          body: input.body,
          priority: input.priority ?? "medium",
          status: "open",
          opened_by: await currentUserId(),
        })
      )
      .select(SELECT)
      .single()
  );
  return toTicket(row);
}

export async function updateTicket(id: string, patch: Partial<Ticket>): Promise<Ticket> {
  const row = unwrap(
    await supabase
      .from("tickets")
      .update(
        nullify({
          ...(patch.subject !== undefined && { subject: patch.subject }),
          ...(patch.body !== undefined && { body: patch.body }),
          ...(patch.status !== undefined && { status: patch.status }),
          ...(patch.priority !== undefined && { priority: patch.priority }),
          ...(patch.assigneeId !== undefined && { assignee_id: patch.assigneeId }),
        })
      )
      .eq("id", id)
      .select(SELECT)
      .single()
  );
  return toTicket(row);
}

export async function deleteTicket(id: string): Promise<void> {
  const { error } = await supabase.from("tickets").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
