import type { Note } from "@/lib/types";
import { currentUserId, nullify, supabase, unwrap } from "./db";
import { toNote } from "./mappers";

const SELECT = "*";

export async function getNotes(): Promise<Note[]> {
  const rows = unwrap(
    await supabase.from("notes").select(SELECT).order("updated_at", { ascending: false })
  );
  return rows.map(toNote);
}

export type CreateNoteInput = { title: string; body?: string };

export async function createNote(input: CreateNoteInput): Promise<Note> {
  const row = unwrap(
    await supabase
      .from("notes")
      .insert(nullify({ title: input.title, body: input.body, author_id: await currentUserId() }))
      .select(SELECT)
      .single()
  );
  return toNote(row);
}

export async function updateNote(id: string, patch: Partial<Note>): Promise<Note> {
  const row = unwrap(
    await supabase
      .from("notes")
      .update(
        nullify({
          ...(patch.title !== undefined && { title: patch.title }),
          ...(patch.body !== undefined && { body: patch.body }),
        })
      )
      .eq("id", id)
      .select(SELECT)
      .single()
  );
  return toNote(row);
}

export async function deleteNote(id: string): Promise<void> {
  const { error } = await supabase.from("notes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
