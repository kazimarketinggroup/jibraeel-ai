"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { primeTeamCache } from "@/lib/lookups";
import type { OrgRole, TeamMember } from "@/lib/types";
import {
  getPendingInvites,
  getTeam,
  inviteMember,
  removeMember,
  updateMember,
} from "@/services/team";

const KEY = ["team"];

export function useTeam() {
  const query = useQuery({ queryKey: KEY, queryFn: getTeam });

  // Keep the synchronous name lookups in step with the live data.
  useEffect(() => {
    if (query.data) primeTeamCache(query.data);
  }, [query.data]);

  return query;
}

/** Invited people who haven't signed up yet. */
export function usePendingInvites() {
  return useQuery({ queryKey: ["team", "invites"], queryFn: getPendingInvites });
}

export function useInviteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, orgRole }: { email: string; orgRole: OrgRole }) =>
      inviteMember(email, orgRole),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<TeamMember> }) =>
      updateMember(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRemoveMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeMember(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
