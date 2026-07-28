"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Note } from "@/lib/types";
import {
  createNote,
  deleteNote,
  getNotes,
  updateNote,
  type CreateNoteInput,
} from "@/services/notes";

const KEY = ["notes"];

export function useNotes() {
  return useQuery({ queryKey: KEY, queryFn: getNotes });
}

export function useCreateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateNoteInput) => createNote(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Note> }) => updateNote(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteNote(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
