import { BarChart3 } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function AnalyticsPage() {
  return (
    <ComingSoon
      title="Analytics"
      subtitle="Trends across your pipeline, revenue and team output."
      icon={BarChart3}
      note="Charts and reports are on the way. For now, the Overview shows your live KPIs."
    />
  );
}
