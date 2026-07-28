"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Ticket } from "@/lib/types";
import {
  createTicket,
  deleteTicket,
  getTickets,
  updateTicket,
  type CreateTicketInput,
} from "@/services/tickets";

const KEY = ["tickets"];

export function useTickets() {
  return useQuery({ queryKey: KEY, queryFn: getTickets });
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTicketInput) => createTicket(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Ticket> }) =>
      updateTicket(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTicket(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
