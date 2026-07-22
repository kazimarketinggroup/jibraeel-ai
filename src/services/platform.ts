// Platform-level queries for the KMG super admin console. These read the
// `admin_*` views, which expose organization metadata and billing only —
// never a customer's deals, invoices or tasks.

import { supabase, unwrap, type Row } from "./db";
import type {
  DbAdminOrganization,
  DbPlan,
  DbPlatformStats,
  DbSubscriptionStatus,
} from "@/lib/supabase/types";

export async function getAdminOrganizations(): Promise<DbAdminOrganization[]> {
  return unwrap(
    await supabase
      .from("admin_organizations")
      .select("*")
      .order("created_at", { ascending: false })
  ) as DbAdminOrganization[];
}

export async function getPlatformStats(): Promise<DbPlatformStats> {
  const rows = unwrap(
    await supabase.from("admin_platform_stats").select("*").limit(1)
  ) as DbPlatformStats[];
  return rows[0];
}

export async function getPlans(): Promise<DbPlan[]> {
  return unwrap(
    await supabase.from("plans").select("*").order("sort_order")
  ) as DbPlan[];
}

export async function updatePlan(
  id: string,
  patch: Partial<DbPlan>
): Promise<DbPlan> {
  return unwrap(
    await supabase
      .from("plans")
      .update({
        ...(patch.name !== undefined && { name: patch.name }),
        ...(patch.description !== undefined && { description: patch.description }),
        ...(patch.price_monthly !== undefined && { price_monthly: patch.price_monthly }),
        ...(patch.price_yearly !== undefined && { price_yearly: patch.price_yearly }),
        ...(patch.seat_limit !== undefined && { seat_limit: patch.seat_limit }),
        ...(patch.is_active !== undefined && { is_active: patch.is_active }),
      })
      .eq("id", id)
      .select("*")
      .single()
  ) as DbPlan;
}

/** Suspend or reactivate a customer account. */
export async function setOrganizationStatus(
  orgId: string,
  status: "active" | "suspended" | "cancelled"
): Promise<void> {
  const { error } = await supabase
    .from("organizations")
    .update({ status })
    .eq("id", orgId);
  if (error) throw new Error(error.message);

  await logPlatformAction(
    status === "active" ? "org.reactivated" : `org.${status}`,
    orgId
  );
}

/** Move a customer onto a different plan, or change their subscription state. */
export async function updateSubscription(
  orgId: string,
  patch: {
    plan_id?: string;
    status?: DbSubscriptionStatus;
    seats?: number;
    billing_interval?: "monthly" | "yearly";
  }
): Promise<void> {
  const { error } = await supabase
    .from("subscriptions")
    .update(patch)
    .eq("org_id", orgId);
  if (error) throw new Error(error.message);

  await logPlatformAction("subscription.updated", orgId, patch);
}

export async function getBillingHistory(orgId?: string): Promise<Row[]> {
  let query = supabase
    .from("billing_history")
    .select("*")
    .order("paid_at", { ascending: false })
    .limit(200);

  if (orgId) query = query.eq("org_id", orgId);

  return unwrap(await query);
}

/** Every sensitive platform action is recorded. */
async function logPlatformAction(
  action: string,
  targetOrg?: string,
  detail?: unknown
): Promise<void> {
  const { data } = await supabase.auth.getUser();

  await supabase.from("platform_audit_log").insert({
    admin_id: data.user?.id ?? null,
    admin_email: data.user?.email ?? null,
    action,
    target_org: targetOrg ?? null,
    detail: detail ?? null,
  });
}

export async function getAuditLog(): Promise<Row[]> {
  return unwrap(
    await supabase
      .from("platform_audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100)
  );
}
