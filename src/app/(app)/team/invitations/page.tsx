import { UserPlus } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function InvitationsPage() {
  return (
    <ComingSoon
      title="Invitations"
      subtitle="See who's been invited and hasn't joined yet."
      icon={UserPlus}
      note="A dedicated invitations view is coming. Invite and resend live on the Members page."
    />
  );
}
