import { Ticket } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function TicketsPage() {
  return (
    <ComingSoon
      title="Tickets"
      subtitle="Open a ticket and track it to resolution."
      icon={Ticket}
      note="Ticketing is on the way. Email support is available today."
    />
  );
}
