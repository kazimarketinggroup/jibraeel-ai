"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getIntegrations, setIntegrationConnected } from "@/services/integrations";

const KEY = ["integrations"];

export function useIntegrations() {
  return useQuery({ queryKey: KEY, queryFn: getIntegrations });
}

export function useSetIntegration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ provider, connected }: { provider: string; connected: boolean }) =>
      setIntegrationConnected(provider, connected),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
