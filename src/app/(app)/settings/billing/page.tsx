import { SettingsView } from "../page";

// Settings opened to the Billing tab — reuses the live plan/seat view.
export default function BillingSettingsPage() {
  return <SettingsView initialTab="billing" />;
}
