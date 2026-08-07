"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import {
  getActivities,
  getNotifications,
  markAllRead,
  markRead,
} from "@/services/notifications";

const KEY = ["notifications"];

export function useNotifications() {
  return useQuery({ queryKey: KEY, queryFn: getNotifications });
}

/**
 * Keep the notification bell live: when a notification row is inserted for this
 * user, refresh the list so the badge and dropdown update without a poll.
 */
export function useRealtimeNotifications(userId?: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`notifications:${userId}:${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => qc.invalidateQueries({ queryKey: KEY })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, qc]);
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useActivities() {
  return useQuery({ queryKey: ["activities"], queryFn: getActivities });
}
