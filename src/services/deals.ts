import type { Deal, DealStage } from "@/lib/types";
import { nullify, supabase, unwrap, unwrapMaybe } from "./db";
import { toDeal } from "./mappers";

const SELECT = "*";

export async function getDeals(): Promise<Deal[]> {
  const rows = unwrap(
    await supabase.from("deals").select(SELECT).order("created_at", { ascending: false })
  );
  return rows.map(toDeal);
}

export async function getDeal(id: string): Promise<Deal | undefined> {
  const row = unwrapMaybe(
    await supabase.from("deals").select(SELECT).eq("id", id).maybeSingle()
  );
  return row ? toDeal(row) : undefined;
}

export type CreateDealInput = Omit<Deal, "id" | "createdAt" | "stageEnteredAt">;

export async function createDeal(input: CreateDealInput): Promise<Deal> {
  const row = unwrap(
    await supabase
      .from("deals")
      .insert(
        nullify({
          title: input.title,
          company: input.company,
          value: input.value,
          stage: input.stage,
          owner_id: input.ownerId,
          contact_name: input.contactName,
          contact_email: input.contactEmail,
          notes: input.notes,
          probability: input.probability,
        })
      )
      .select(SELECT)
      .single()
  );
  return toDeal(row);
}

export async function updateDeal(id: string, patch: Partial<Deal>): Promise<Deal> {
  const row = unwrap(
    await supabase
      .from("deals")
      .update(
        nullify({
          ...(patch.title !== undefined && { title: patch.title }),
          ...(patch.company !== undefined && { company: patch.company }),
          ...(patch.value !== undefined && { value: patch.value }),
          ...(patch.stage !== undefined && { stage: patch.stage }),
          ...(patch.ownerId !== undefined && { owner_id: patch.ownerId }),
          ...(patch.contactName !== undefined && { contact_name: patch.contactName }),
          ...(patch.contactEmail !== undefined && { contact_email: patch.contactEmail }),
          ...(patch.notes !== undefined && { notes: patch.notes }),
          ...(patch.probability !== undefined && { probability: patch.probability }),
        })
      )
      .eq("id", id)
      .select(SELECT)
      .single()
  );
  return toDeal(row);
}

/** `stage_entered_at` is stamped by a database trigger. */
export async function moveDealStage(id: string, stage: DealStage): Promise<Deal> {
  return updateDeal(id, { stage });
}

export async function deleteDeal(id: string): Promise<void> {
  const { error } = await supabase.from("deals").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
