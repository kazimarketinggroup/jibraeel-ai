"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
