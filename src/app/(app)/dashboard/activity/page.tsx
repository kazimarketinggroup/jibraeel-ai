import { Activity } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function RecentActivityPage() {
  return (
    <ComingSoon
      title="Recent Activity"
      subtitle="Everything happening across your workspace, newest first."
      icon={Activity}
      note="A dedicated activity stream is coming. The Overview already lists recent activity."
    />
  );
}
