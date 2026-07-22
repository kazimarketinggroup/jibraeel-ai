"use client";

import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { primeTeamCache } from "@/lib/lookups";
import type { OrgRole, TeamMember } from "@/lib/types";
import {
  getPendingInvites,
  getTeam,
  inviteMember,
  removeMember,
  sendInviteEmail,
  updateMember,
} from "@/services/team";

const KEY = ["team"];

export function useTeam() {
  // Seat usage is checked against the plan limit, so this must reflect who's
  // actually in the workspace right now rather than a cached snapshot.
  const query = useQuery({
    queryKey: KEY,
    queryFn: getTeam,
    staleTime: 0,
    refetchOnMount: true,
  });

  // Keep the synchronous name lookups in step with the live data.
  useEffect(() => {
    if (query.data) primeTeamCache(query.data);
  }, [query.data]);

  return query;
}

/** Invited people who haven't signed up yet. */
export function usePendingInvites() {
  return useQuery({
    queryKey: ["team", "invites"],
    queryFn: getPendingInvites,
    staleTime: 0,
    refetchOnMount: true,
  });
}

/**
 * Send an existing invitation again, reusing the same token — no new row.
 * Rate limited to once a minute per invite so a double-click doesn't spam
 * someone's inbox.
 */
export function useResendInvite() {
  const lastSentAt = useRef<Record<string, number>>({});

  return useMutation({
    mutationFn: async (inviteId: string) => {
      const previous = lastSentAt.current[inviteId] ?? 0;
      const waited = Date.now() - previous;

      if (waited < RESEND_COOLDOWN_MS) {
        const seconds = Math.ceil((RESEND_COOLDOWN_MS - waited) / 1000);
        throw new Error(`Already sent — try again in ${seconds}s`);
      }

      await sendInviteEmail(inviteId);
      lastSentAt.current[inviteId] = Date.now();
    },
  });
}

const RESEND_COOLDOWN_MS = 60_000;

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
