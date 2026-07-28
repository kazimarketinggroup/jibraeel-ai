import { FileSignature } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function ProposalsPage() {
  return (
    <ComingSoon
      title="Proposals"
      subtitle="Draft, send and track proposals before they become deals."
      icon={FileSignature}
      note="Proposal building is on the roadmap. Deals and invoicing are live today."
    />
  );
}
