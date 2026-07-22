import type { Client } from "@/lib/types";
import { nullify, supabase, unwrap, unwrapMaybe } from "./db";
import { toClient } from "./mappers";

const SELECT = "*";

export async function getClients(): Promise<Client[]> {
  const rows = unwrap(
    await supabase.from("clients").select(SELECT).order("company_name")
  );
  return rows.map(toClient);
}

export async function getClient(id: string): Promise<Client | undefined> {
  const row = unwrapMaybe(
    await supabase.from("clients").select(SELECT).eq("id", id).maybeSingle()
  );
  return row ? toClient(row) : undefined;
}

export type CreateClientInput = Omit<Client, "id" | "createdAt">;

export async function createClient(input: CreateClientInput): Promise<Client> {
  const row = unwrap(
    await supabase
      .from("clients")
      .insert(
        nullify({
          name: input.name,
          company_name: input.companyName,
          email: input.email,
          phone: input.phone,
          website: input.website,
          address: input.address,
          status: input.status,
          notes: input.notes,
          owner_id: input.ownerId,
        })
      )
      .select(SELECT)
      .single()
  );
  return toClient(row);
}

export async function updateClient(
  id: string,
  patch: Partial<Client>
): Promise<Client> {
  const row = unwrap(
    await supabase
      .from("clients")
      .update(
        nullify({
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.companyName !== undefined && { company_name: patch.companyName }),
          ...(patch.email !== undefined && { email: patch.email }),
          ...(patch.phone !== undefined && { phone: patch.phone }),
          ...(patch.website !== undefined && { website: patch.website }),
          ...(patch.address !== undefined && { address: patch.address }),
          ...(patch.status !== undefined && { status: patch.status }),
          ...(patch.notes !== undefined && { notes: patch.notes }),
          ...(patch.ownerId !== undefined && { owner_id: patch.ownerId }),
        })
      )
      .eq("id", id)
      .select(SELECT)
      .single()
  );
  return toClient(row);
}

export async function deleteClient(id: string): Promise<void> {
  const { error } = await supabase.from("clients").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
