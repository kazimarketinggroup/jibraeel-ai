"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAdminOrganizations,
  getAuditLog,
  getBillingHistory,
  getPlans,
  getPlatformStats,
  setOrganizationStatus,
  updatePlan,
  updateSubscription,
} from "@/services/platform";
import type { DbPlan, DbSubscriptionStatus } from "@/lib/supabase/types";

/**
 * The console reports on live customer activity — seats used, subscription
 * state — so it opts out of the app-wide 5 minute cache. Without this,
 * returning to the page could show member counts several minutes old.
 */
const ADMIN_QUERY_OPTIONS = {
  staleTime: 0,
  refetchOnMount: true as const,
  refetchOnWindowFocus: true as const,
};

export function useAdminOrganizations() {
  return useQuery({
    queryKey: ["admin", "orgs"],
    queryFn: getAdminOrganizations,
    ...ADMIN_QUERY_OPTIONS,
  });
}

export function usePlatformStats() {
  return useQuery({
    queryKey: ["admin", "stats"],
    queryFn: getPlatformStats,
    ...ADMIN_QUERY_OPTIONS,
  });
}

export function usePlans() {
  return useQuery({ queryKey: ["admin", "plans"], queryFn: getPlans });
}

export function useBillingHistory(orgId?: string) {
  return useQuery({
    queryKey: ["admin", "billing", orgId ?? "all"],
    queryFn: () => getBillingHistory(orgId),
  });
}

export function useAuditLog() {
  return useQuery({ queryKey: ["admin", "audit"], queryFn: getAuditLog });
}

export function useSetOrgStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      orgId,
      status,
    }: {
      orgId: string;
      status: "active" | "suspended" | "cancelled";
    }) => setOrganizationStatus(orgId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      orgId,
      patch,
    }: {
      orgId: string;
      patch: {
        plan_id?: string;
        status?: DbSubscriptionStatus;
        seats?: number;
        billing_interval?: "monthly" | "yearly";
      };
    }) => updateSubscription(orgId, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<DbPlan> }) =>
      updatePlan(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
}
