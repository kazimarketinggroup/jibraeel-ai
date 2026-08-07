import type { ChatMessage, Conversation, ConversationMember } from "@/lib/types";
import { currentUserId, supabase, unwrap } from "./db";
import { toChatMessage, toConversation } from "./mappers";

const CONV_SELECT = "*, conversation_members(*)";

/** All conversations the current user is in, with members, last message and
 *  an unread count computed from their last_read_at. */
export async function getConversations(): Promise<Conversation[]> {
  const uid = await currentUserId();
  const rows = unwrap(await supabase.from("conversations").select(CONV_SELECT));
  const convos: Conversation[] = rows.map(toConversation);
  if (convos.length === 0) return [];

  // Pull the latest message per conversation in one query, newest first.
  const ids = convos.map((c) => c.id);
  const msgs: ChatMessage[] = unwrap(
    await supabase
      .from("messages")
      .select("*")
      .in("conversation_id", ids)
      .order("created_at", { ascending: false })
  ).map(toChatMessage);

  for (const c of convos) {
    const mine = c.members.find((m: ConversationMember) => m.profileId === uid);
    const convoMsgs = msgs.filter((m) => m.conversationId === c.id);
    c.lastMessage = convoMsgs[0];
    c.unread = mine
      ? convoMsgs.filter(
          (m) => m.senderId !== uid && new Date(m.createdAt) > new Date(mine.lastReadAt)
        ).length
      : 0;
  }

  // Most recently active first.
  convos.sort((a, b) => {
    const at = a.lastMessage?.createdAt ?? a.createdAt;
    const bt = b.lastMessage?.createdAt ?? b.createdAt;
    return new Date(bt).getTime() - new Date(at).getTime();
  });
  return convos;
}

export async function getMessages(conversationId: string): Promise<ChatMessage[]> {
  const rows = unwrap(
    await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
  );
  return rows.map(toChatMessage);
}

export async function sendMessage(input: {
  conversationId: string;
  content?: string;
  attachment?: {
    url: string;
    type: "image" | "video" | "pdf" | "file";
    name: string;
    size: number;
  };
}): Promise<ChatMessage> {
  const uid = await currentUserId();
  const row = unwrap(
    await supabase
      .from("messages")
      .insert({
        conversation_id: input.conversationId,
        sender_id: uid,
        content: input.content ?? null,
        attachment_url: input.attachment?.url ?? null,
        attachment_type: input.attachment?.type ?? null,
        attachment_name: input.attachment?.name ?? null,
        attachment_size: input.attachment?.size ?? null,
      })
      .select("*")
      .single()
  );
  // Reading our own message back also counts as having read the thread.
  await markRead(input.conversationId);
  return toChatMessage(row);
}

const BUCKET = "chat-attachments";

/** Classify a file into the four attachment kinds the UI renders. */
export function attachmentKind(file: { type: string; name: string }): "image" | "video" | "pdf" | "file" {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) return "pdf";
  return "file";
}

/**
 * Upload a chat attachment to the private bucket under the org/conversation
 * path, then return what sendMessage needs. The org id comes from the caller's
 * own membership row so the path matches the storage policy.
 */
export async function uploadAttachment(input: {
  conversationId: string;
  orgId: string;
  file: File;
  onProgress?: (pct: number) => void;
}): Promise<{ url: string; type: "image" | "video" | "pdf" | "file"; name: string; size: number }> {
  const messageId = crypto.randomUUID();
  const safeName = input.file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${input.orgId}/${input.conversationId}/${messageId}-${safeName}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, input.file, {
    contentType: input.file.type || "application/octet-stream",
    upsert: false,
  });
  if (error) throw new Error(error.message);
  input.onProgress?.(100);

  // Store the path; the UI turns it into a short-lived signed URL on demand.
  return {
    url: path,
    type: attachmentKind(input.file),
    name: input.file.name,
    size: input.file.size,
  };
}

/** A short-lived signed URL for a stored attachment path. */
export async function signedAttachmentUrl(path: string, expiresIn = 3600): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresIn);
  if (error) return null;
  return data.signedUrl;
}

/** Move the viewer's last_read_at to now for a conversation. */
export async function markRead(conversationId: string): Promise<void> {
  const uid = await currentUserId();
  if (!uid) return;
  await supabase
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .eq("profile_id", uid);
}

/** Find an existing 1:1 with `otherId`, or create one. */
export async function openDirectConversation(otherId: string): Promise<string> {
  const uid = await currentUserId();
  if (!uid) throw new Error("Not signed in");

  // Look for a direct conversation containing exactly the two of us.
  const existing: Conversation[] = unwrap(
    await supabase.from("conversations").select(CONV_SELECT)
  ).map(toConversation);
  const match = existing.find(
    (c) =>
      c.type === "direct" &&
      c.members.length === 2 &&
      c.members.some((m: ConversationMember) => m.profileId === uid) &&
      c.members.some((m: ConversationMember) => m.profileId === otherId)
  );
  if (match) return match.id;

  const conv = unwrap(
    await supabase.from("conversations").insert({ type: "direct", created_by: uid }).select("*").single()
  );
  await supabase.from("conversation_members").insert([
    { conversation_id: conv.id, profile_id: uid },
    { conversation_id: conv.id, profile_id: otherId },
  ]);
  return conv.id;
}

/** Add members to an existing group. org_id is stamped by trigger. */
export async function addGroupMembers(
  conversationId: string,
  memberIds: string[]
): Promise<void> {
  if (memberIds.length === 0) return;
  const { error } = await supabase
    .from("conversation_members")
    .upsert(
      memberIds.map((profile_id) => ({ conversation_id: conversationId, profile_id })),
      { onConflict: "conversation_id,profile_id", ignoreDuplicates: true }
    );
  if (error) throw new Error(error.message);
}

/** Remove a member from a group. */
export async function removeGroupMember(
  conversationId: string,
  profileId: string
): Promise<void> {
  const { error } = await supabase
    .from("conversation_members")
    .delete()
    .eq("conversation_id", conversationId)
    .eq("profile_id", profileId);
  if (error) throw new Error(error.message);
}

/** Delete a whole conversation (messages + members cascade). */
export async function deleteConversation(conversationId: string): Promise<void> {
  const { error } = await supabase.from("conversations").delete().eq("id", conversationId);
  if (error) throw new Error(error.message);
}

/** Create a named group with the given members (plus the creator). */
export async function createGroupConversation(
  name: string,
  memberIds: string[]
): Promise<string> {
  const uid = await currentUserId();
  if (!uid) throw new Error("Not signed in");
  const conv = unwrap(
    await supabase
      .from("conversations")
      .insert({ type: "group", name, created_by: uid })
      .select("*")
      .single()
  );
  const all = Array.from(new Set([uid, ...memberIds]));
  await supabase
    .from("conversation_members")
    .insert(all.map((profile_id) => ({ conversation_id: conv.id, profile_id })));
  return conv.id;
}

/** In-app notification for recipients who aren't looking at the thread. Best
 *  effort — a failure here must never block sending. Reuses the existing
 *  notifications table + bell. */
export async function notifyRecipients(input: {
  conversationId: string;
  recipientIds: string[];
  senderName: string;
  preview: string;
}): Promise<void> {
  if (input.recipientIds.length === 0) return;
  try {
    await supabase.from("notifications").insert(
      input.recipientIds.map((user_id) => ({
        user_id,
        type: "team" as const,
        title: `New message from ${input.senderName}`,
        body: input.preview.slice(0, 140),
        actor_name: input.senderName,
        link: "/chat",
      }))
    );
  } catch {
    /* non-fatal */
  }
}
