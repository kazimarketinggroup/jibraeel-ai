import { SettingsView } from "../page";

// Same settings screen, opened straight to the Profile tab. Reuses the
// working profile form rather than duplicating it.
export default function ProfileSettingsPage() {
  return <SettingsView initialTab="profile" />;
}
