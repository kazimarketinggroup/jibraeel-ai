import { SlidersHorizontal } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function PreferencesPage() {
  return (
    <ComingSoon
      title="Preferences"
      subtitle="Theme, notifications and personal defaults."
      icon={SlidersHorizontal}
      note="Preference controls are coming soon. Theme toggle lives in the top bar."
    />
  );
}
