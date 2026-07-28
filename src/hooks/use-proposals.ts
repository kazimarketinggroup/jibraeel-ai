"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Proposal } from "@/lib/types";
import {
  createProposal,
  deleteProposal,
  getProposals,
  updateProposal,
  type CreateProposalInput,
} from "@/services/proposals";

const KEY = ["proposals"];

export function useProposals() {
  return useQuery({ queryKey: KEY, queryFn: getProposals });
}

export function useCreateProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProposalInput) => createProposal(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Proposal> }) =>
      updateProposal(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteProposal(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
