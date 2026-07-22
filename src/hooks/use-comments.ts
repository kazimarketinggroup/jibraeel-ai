"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addComment,
  deleteComment,
  getProjectComments,
  getTaskComments,
  type AddCommentInput,
} from "@/services/comments";

export function useProjectComments(projectId: string) {
  return useQuery({
    queryKey: ["comments", "project", projectId],
    queryFn: () => getProjectComments(projectId),
    enabled: !!projectId,
  });
}

export function useTaskComments(taskId: string) {
  return useQuery({
    queryKey: ["comments", "task", taskId],
    queryFn: () => getTaskComments(taskId),
    enabled: !!taskId,
  });
}

export function useAddComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AddCommentInput) => addComment(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments"] }),
  });
}

export function useDeleteComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteComment(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments"] }),
  });
}
