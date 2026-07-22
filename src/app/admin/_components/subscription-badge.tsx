import { Badge } from "@/components/ui/badge";
import type { DbSubscriptionStatus } from "@/lib/supabase/types";

const META: Record<
  DbSubscriptionStatus,
  { label: string; variant: "success" | "info" | "warning" | "danger" | "muted" }
> = {
  active: { label: "Active", variant: "success" },
  trialing: { label: "Trial", variant: "info" },
  past_due: { label: "Past due", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "muted" },
  expired: { label: "Expired", variant: "warning" },
};

export function subscriptionBadge(status: DbSubscriptionStatus | null) {
  if (!status) return <Badge variant="muted">No plan</Badge>;
  const meta = META[status];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}
