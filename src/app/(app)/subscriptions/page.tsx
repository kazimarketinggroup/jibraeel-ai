import { RefreshCw } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function SubscriptionsPage() {
  return (
    <ComingSoon
      title="Subscriptions"
      subtitle="Recurring plans and renewals for your clients."
      icon={RefreshCw}
      note="Subscription billing is on the roadmap. One-off invoices and payments are available today."
    />
  );
}
