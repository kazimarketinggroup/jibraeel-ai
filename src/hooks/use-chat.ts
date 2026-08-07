"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { toChatMessage } from "@/services/mappers";
import { playMessageSound } from "@/lib/chat-sound";
import {
  addGroupMembers,
  attachmentKind,
  createGroupConversation,
  deleteConversation,
  getConversations,
  getMessages,
  markRead,
  notifyRecipients,
  openDirectConversation,
  removeGroupMember,
  sendMessage,
  signedAttachmentUrl,
  uploadAttachment,
} from "@/services/chat";
import type { ChatMessage } from "@/lib/types";

const CONVOS = ["conversations"];
const messagesKey = (id: string) => ["messages", id];

export function useConversations() {
  return useQuery({ queryKey: CONVOS, queryFn: getConversations });
}

/** Total unread across all conversations — for the sidebar badge. */
export function useTotalUnread(): number {
  const { data } = useConversations();
  return (data ?? []).reduce((s, c) => s + c.unread, 0);
}

export function useMessages(conversationId: string | null) {
  return useQuery({
    queryKey: messagesKey(conversationId ?? "none"),
    queryFn: () => getMessages(conversationId!),
    enabled: !!conversationId,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: sendMessage,
    onSuccess: (_msg, vars) => {
      qc.invalidateQueries({ queryKey: messagesKey(vars.conversationId) });
      qc.invalidateQueries({ queryKey: CONVOS });
    },
  });
}

export function useOpenDirect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (otherId: string) => openDirectConversation(otherId),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONVOS }),
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ name, memberIds }: { name: string; memberIds: string[] }) =>
      createGroupConversation(name, memberIds),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONVOS }),
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) => markRead(conversationId),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONVOS }),
  });
}

export function useAddGroupMembers() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, memberIds }: { conversationId: string; memberIds: string[] }) =>
      addGroupMembers(conversationId, memberIds),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONVOS }),
  });
}

export function useRemoveGroupMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, profileId }: { conversationId: string; profileId: string }) =>
      removeGroupMember(conversationId, profileId),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONVOS }),
  });
}

export function useDeleteConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) => deleteConversation(conversationId),
    onSuccess: () => qc.invalidateQueries({ queryKey: CONVOS }),
  });
}

export { notifyRecipients, uploadAttachment, signedAttachmentUrl, attachmentKind };

/**
 * Realtime subscription for the OPEN conversation. New messages land in the
 * cache immediately; the subscription is torn down and re-created whenever the
 * conversation changes, so there's no leak and no cross-talk between threads.
 */
export function useRealtimeMessages(conversationId: string | null) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!conversationId) return;
    // Unique per mount so a StrictMode double-invoke (or re-open of the same
    // thread) never re-attaches listeners to an already-subscribed channel.
    const channel = supabase
      .channel(`conversation:${conversationId}:${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const msg = toChatMessage(payload.new);
          qc.setQueryData<ChatMessage[]>(messagesKey(conversationId), (prev) => {
            if (!prev) return [msg];
            if (prev.some((m) => m.id === msg.id)) return prev; // de-dupe our own echo
            return [...prev, msg];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, qc]);
}

/**
 * Org-wide subscription so the conversation LIST stays fresh — a new message in
 * any thread (or a new conversation) refreshes previews and unread badges. When
 * `meId` is given, a message from someone else plays a soft sound.
 */
export function useRealtimeConversationList(meId?: string) {
  const qc = useQueryClient();

  useEffect(() => {
    // A unique channel name per hook instance. Several components use this hook
    // (the sidebar badge and the chat page), and Supabase keys channels by
    // name — a shared name would hand back an already-subscribed channel and
    // throw when the second instance tries to attach its listeners.
    const channel = supabase
      .channel(`chat:list:${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        qc.invalidateQueries({ queryKey: CONVOS });
        // Blip only for messages someone else sent.
        const senderId = (payload.new as { sender_id?: string }).sender_id;
        if (meId && senderId && senderId !== meId) playMessageSound();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "conversation_members" }, () => {
        qc.invalidateQueries({ queryKey: CONVOS });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc, meId]);
}
