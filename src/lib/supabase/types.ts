/**
 * Shapes returned by Supabase, mirroring the SQL schema. Kept hand-written
 * (rather than generated) so it stays readable alongside `src/lib/types.ts`,
 * which holds the app-facing camelCase models.
 */

export type DbOrgRole = "owner" | "admin" | "employee";
export type DbMemberStatus = "active" | "suspended" | "pending";
export type DbOrgStatus = "active" | "suspended" | "cancelled";
export type DbSubscriptionStatus =
  | "trialing"
  | "active"
  | "past_due"
  | "cancelled"
  | "expired";
export type DbBillingInterval = "monthly" | "yearly";

export interface DbProfile {
  id: string;
  org_id: string | null;
  name: string;
  email: string;
  avatar_url: string | null;
  title: string | null;
  org_role: DbOrgRole;
  status: DbMemberStatus;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface DbOrganization {
  id: string;
  name: string;
  slug: string | null;
  logo_url: string | null;
  industry: string | null;
  size: string | null;
  address: string | null;
  default_tax_rate: number;
  status: DbOrgStatus;
  onboarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbPlan {
  id: string;
  name: string;
  description: string | null;
  price_monthly: number;
  price_yearly: number;
  seat_limit: number | null;
  features: string[];
  is_active: boolean;
  sort_order: number;
}

export interface DbSubscription {
  id: string;
  org_id: string;
  plan_id: string;
  status: DbSubscriptionStatus;
  billing_interval: DbBillingInterval;
  seats: number;
  trial_ends_at: string | null;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  cancelled_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
}

/** Row shape of the `admin_organizations` view. */
export interface DbAdminOrganization {
  id: string;
  name: string;
  slug: string | null;
  status: DbOrgStatus;
  industry: string | null;
  size: string | null;
  created_at: string;
  plan_id: string | null;
  plan_name: string | null;
  subscription_status: DbSubscriptionStatus | null;
  billing_interval: DbBillingInterval | null;
  seats_purchased: number | null;
  seat_limit: number | null;
  trial_ends_at: string | null;
  current_period_end: string | null;
  /** Seats in use = active members + invitations not yet accepted. */
  member_count: number;
  active_members: number;
  pending_invites: number;
  owner_email: string | null;
  lifetime_value: number;
}

/** Row shape of the `admin_platform_stats` view. */
export interface DbPlatformStats {
  total_orgs: number;
  active_orgs: number;
  total_users: number;
  trialing: number;
  paying: number;
  past_due: number;
  lifetime_revenue: number;
  revenue_this_month: number;
}
