import type { Proposal } from "@/lib/types";
import { currentUserId, nullify, supabase, unwrap } from "./db";
import { toProposal } from "./mappers";

const SELECT = "*";

export async function getProposals(): Promise<Proposal[]> {
  const rows = unwrap(
    await supabase.from("proposals").select(SELECT).order("updated_at", { ascending: false })
  );
  return rows.map(toProposal);
}

export type CreateProposalInput = {
  title: string;
  clientId?: string;
  clientName?: string;
  amount: number;
  status?: Proposal["status"];
  notes?: string;
};

export async function createProposal(input: CreateProposalInput): Promise<Proposal> {
  const row = unwrap(
    await supabase
      .from("proposals")
      .insert(
        nullify({
          title: input.title,
          client_id: input.clientId,
          client_name: input.clientName,
          amount: input.amount,
          status: input.status ?? "draft",
          notes: input.notes,
          author_id: await currentUserId(),
        })
      )
      .select(SELECT)
      .single()
  );
  return toProposal(row);
}

export async function updateProposal(id: string, patch: Partial<Proposal>): Promise<Proposal> {
  const row = unwrap(
    await supabase
      .from("proposals")
      .update(
        nullify({
          ...(patch.title !== undefined && { title: patch.title }),
          ...(patch.clientId !== undefined && { client_id: patch.clientId }),
          ...(patch.clientName !== undefined && { client_name: patch.clientName }),
          ...(patch.amount !== undefined && { amount: patch.amount }),
          ...(patch.status !== undefined && { status: patch.status }),
          ...(patch.notes !== undefined && { notes: patch.notes }),
        })
      )
      .eq("id", id)
      .select(SELECT)
      .single()
  );
  return toProposal(row);
}

export async function deleteProposal(id: string): Promise<void> {
  const { error } = await supabase.from("proposals").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
