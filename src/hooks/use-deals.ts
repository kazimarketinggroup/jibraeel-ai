"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Deal, DealStage } from "@/lib/types";
import {
  createDeal,
  deleteDeal,
  getDeals,
  moveDealStage,
  updateDeal,
  type CreateDealInput,
} from "@/services/deals";

const KEY = ["deals"];

export function useDeals() {
  return useQuery({ queryKey: KEY, queryFn: getDeals });
}

export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDealInput) => createDeal(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Deal> }) =>
      updateDeal(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useMoveDealStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: DealStage }) =>
      moveDealStage(id, stage),
    // Optimistic update for smooth kanban drag
    onMutate: async ({ id, stage }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<Deal[]>(KEY);
      qc.setQueryData<Deal[]>(KEY, (old) =>
        old?.map((d) =>
          d.id === id ? { ...d, stage, stageEnteredAt: new Date().toISOString() } : d
        )
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDeal(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
