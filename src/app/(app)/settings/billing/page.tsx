import { CreditCard } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function BillingPage() {
  return (
    <ComingSoon
      title="Billing"
      subtitle="Your plan, seats and payment method."
      icon={CreditCard}
      note="Self-serve billing is coming soon. Your current plan shows on the Company settings."
    />
  );
}
