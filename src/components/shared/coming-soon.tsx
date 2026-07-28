import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";

/**
 * A tidy placeholder for a section that's in the nav but not built yet. Real
 * enough to navigate to without a 404, honest about being on the way.
 */
export function ComingSoon({
  title,
  subtitle,
  icon: Icon,
  note,
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  note?: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} subtitle={subtitle} />
      <Card className="flex flex-col items-center justify-center gap-4 px-6 py-20 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
          <Icon className="h-6 w-6" />
        </span>
        <div className="max-w-sm space-y-1.5">
          <p className="text-base font-semibold">Coming soon</p>
          <p className="text-sm text-muted-foreground">
            {note ?? `${title} isn't ready yet — it'll show up here once it's built.`}
          </p>
        </div>
      </Card>
    </div>
  );
}
