import { UserCircle } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function ProfileSettingsPage() {
  return (
    <ComingSoon
      title="Profile"
      subtitle="Your name, avatar and personal details."
      icon={UserCircle}
      note="A standalone profile page is coming. You can edit your profile now under the Profile tab in Company settings."
    />
  );
}
