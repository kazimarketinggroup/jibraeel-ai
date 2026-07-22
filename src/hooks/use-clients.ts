"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { primeClientCache } from "@/lib/lookups";
import type { Client } from "@/lib/types";
import {
  createClient,
  deleteClient,
  getClient,
  getClients,
  updateClient,
  type CreateClientInput,
} from "@/services/clients";

const KEY = ["clients"];

export function useClients() {
  const query = useQuery({ queryKey: KEY, queryFn: getClients });

  // Keep the synchronous client-name lookups in step with the live data.
  useEffect(() => {
    if (query.data) primeClientCache(query.data);
  }, [query.data]);

  return query;
}

export function useClient(id: string) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => getClient(id),
    enabled: !!id,
  });
}

export function useCreateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateClientInput) => createClient(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Client> }) =>
      updateClient(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteClient(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
