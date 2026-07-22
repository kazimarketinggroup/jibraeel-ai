import type { Attachment, Comment } from "@/lib/types";
import { supabase, unwrap } from "./db";
import { toComment } from "./mappers";

const SELECT = "*, comment_attachments(*)";

export async function getProjectComments(projectId: string): Promise<Comment[]> {
  const rows = unwrap(
    await supabase
      .from("comments")
      .select(SELECT)
      .eq("project_id", projectId)
      .order("created_at")
  );
  return rows.map(toComment);
}

export async function getTaskComments(taskId: string): Promise<Comment[]> {
  const rows = unwrap(
    await supabase
      .from("comments")
      .select(SELECT)
      .eq("task_id", taskId)
      .order("created_at")
  );
  return rows.map(toComment);
}

export interface AddCommentInput {
  authorId: string;
  body: string;
  projectId?: string;
  taskId?: string;
  attachments?: Attachment[];
}

export async function addComment(input: AddCommentInput): Promise<Comment> {
  const row = unwrap(
    await supabase
      .from("comments")
      .insert({
        author_id: input.authorId,
        body: input.body,
        project_id: input.projectId ?? null,
        task_id: input.taskId ?? null,
      })
      .select("*")
      .single()
  );

  if (input.attachments?.length) {
    const { error } = await supabase.from("comment_attachments").insert(
      input.attachments.map((a) => ({
        comment_id: row.id,
        kind: a.kind,
        name: a.name,
        url: a.url,
        size_bytes: a.size ?? null,
        mime_type: a.mimeType ?? null,
      }))
    );
    if (error) throw new Error(error.message);
  }

  const full = unwrap(
    await supabase.from("comments").select(SELECT).eq("id", row.id).single()
  );
  return toComment(full);
}

export async function deleteComment(id: string): Promise<void> {
  const { error } = await supabase.from("comments").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
