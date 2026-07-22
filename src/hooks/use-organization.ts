"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/auth/session-provider";
import {
  getMyOrganization,
  getMySubscription,
  updateMyOrganization,
  uploadLogo,
  type UpdateOrganizationInput,
} from "@/services/organization";

const KEY = ["organization"];

export function useOrganization() {
  return useQuery({ queryKey: KEY, queryFn: getMyOrganization });
}

export function useSubscription() {
  return useQuery({ queryKey: ["subscription"], queryFn: getMySubscription });
}

export function useUpdateOrganization() {
  const qc = useQueryClient();
  const { refresh } = useSession();
  return useMutation({
    mutationFn: (patch: UpdateOrganizationInput) => updateMyOrganization(patch),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: KEY });
      // The session caches the organization too — keep the two in step, or
      // gates that read it (like the onboarding check) act on stale data.
      await refresh();
    },
  });
}

export function useUploadLogo() {
  const qc = useQueryClient();
  const { refresh } = useSession();
  return useMutation({
    mutationFn: (file: File) => uploadLogo(file),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: KEY });
      await refresh();
    },
  });
}
