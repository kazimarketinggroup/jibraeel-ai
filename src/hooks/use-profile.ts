"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/auth/session-provider";
import {
  deleteMyOrganization,
  updateMyProfile,
  uploadMyAvatar,
  type UpdateProfileInput,
} from "@/services/profile";

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { refresh } = useSession();
  return useMutation({
    mutationFn: (patch: UpdateProfileInput) => updateMyProfile(patch),
    onSuccess: async () => {
      // The team list and the session both hold a copy of the profile.
      await qc.invalidateQueries({ queryKey: ["team"] });
      await refresh();
    },
  });
}

export function useUploadAvatar() {
  const qc = useQueryClient();
  const { refresh } = useSession();
  return useMutation({
    mutationFn: (file: File) => uploadMyAvatar(file),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["team"] });
      await refresh();
    },
  });
}

export function useDeleteOrganization() {
  return useMutation({
    mutationFn: () => deleteMyOrganization(),
  });
}
