"use client";

import { useSession } from "@/components/auth/session-provider";
import { useSubscription } from "@/hooks/use-organization";

export type LockReason = "suspended" | "cancelled" | "expired" | "trial_ended";

export interface OrgAccess {
  /** Still working out whether this workspace is usable. */
  loading: boolean;
  /** The workspace can be used normally. */
  allowed: boolean;
  reason: LockReason | null;
  /** When the plan or trial ran out, for the message. */
  endedAt: string | null;
  /** Payment failed but access continues — worth warning about. */
  pastDue: boolean;
}

/**
 * Whether the signed-in user's workspace is usable, and if not, why.
 *
 * Mirrors `org_is_active()` in the database, which is what actually enforces
 * this — the UI just explains the situation nicely.
 */
export function useOrgAccess(): OrgAccess {
  const { organization, isSuperAdmin, loading: sessionLoading } = useSession();
  const { data: subscription, isLoading: subLoading } = useSubscription();

  // Platform staff don't belong to a workspace, so none of this applies.
  if (isSuperAdmin) {
    return { loading: false, allowed: true, reason: null, endedAt: null, pastDue: false };
  }

  if (sessionLoading || subLoading || !organization) {
    return { loading: true, allowed: false, reason: null, endedAt: null, pastDue: false };
  }

  // A super admin suspending the account outranks anything billing says.
  if (organization.status === "suspended") {
    return { loading: false, allowed: false, reason: "suspended", endedAt: null, pastDue: false };
  }
  if (organization.status === "cancelled") {
    return { loading: false, allowed: false, reason: "cancelled", endedAt: null, pastDue: false };
  }

  // No subscription row yet (a workspace mid-signup) — let them through.
  if (!subscription) {
    return { loading: false, allowed: true, reason: null, endedAt: null, pastDue: false };
  }

  if (subscription.status === "expired" || subscription.status === "cancelled") {
    return {
      loading: false,
      allowed: false,
      reason: "expired",
      endedAt: subscription.current_period_end ?? subscription.trial_ends_at ?? null,
      pastDue: false,
    };
  }

  if (
    subscription.status === "trialing" &&
    subscription.trial_ends_at &&
    new Date(subscription.trial_ends_at) < new Date()
  ) {
    return {
      loading: false,
      allowed: false,
      reason: "trial_ended",
      endedAt: subscription.trial_ends_at,
      pastDue: false,
    };
  }

  // A failed payment warns rather than locks — people deserve a grace period.
  return {
    loading: false,
    allowed: true,
    reason: null,
    endedAt: null,
    pastDue: subscription.status === "past_due",
  };
}
