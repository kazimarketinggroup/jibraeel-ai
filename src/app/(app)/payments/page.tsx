import { CreditCard } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function PaymentsPage() {
  return (
    <ComingSoon
      title="Payments"
      subtitle="Track incoming payments and reconcile them to invoices."
      icon={CreditCard}
      note="Payment tracking arrives with billing. Invoices already track paid status."
    />
  );
}
