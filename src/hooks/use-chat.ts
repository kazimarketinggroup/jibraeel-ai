"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { toChatMessage } from "@/services/mappers";
import {
  createGroupConversation,
  getConversations,
  getMessages,
  markRead,
  notifyRecipients,
  openDirectConversation,
  sendMessage,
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

export { notifyRecipients };

/**
 * Realtime subscription for the OPEN conversation. New messages land in the
 * cache immediately; the subscription is torn down and re-created whenever the
 * conversation changes, so there's no leak and no cross-talk between threads.
 */
export function useRealtimeMessages(conversationId: string | null) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!conversationId) return;
    const channel = supabase
      .channel(`conversation:${conversationId}`)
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
 * any thread (or a new conversation) refreshes previews and unread badges.
 */
export function useRealtimeConversationList() {
  const qc = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("chat:list")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
        qc.invalidateQueries({ queryKey: CONVOS });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "conversation_members" }, () => {
        qc.invalidateQueries({ queryKey: CONVOS });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);
}
