import { Zap } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function QuickActionsPage() {
  return (
    <ComingSoon
      title="Quick Actions"
      subtitle="Jump straight into the things you do most."
      icon={Zap}
      note="Shortcut tiles for creating deals, tasks and invoices are coming soon."
    />
  );
}
