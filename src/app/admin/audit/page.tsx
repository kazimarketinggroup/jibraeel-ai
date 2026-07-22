"use client";

import { ScrollText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { useAuditLog } from "@/hooks/use-platform";
import { relativeTime } from "@/lib/format";

export default function AdminAuditPage() {
  const { data: entries, isLoading } = useAuditLog();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        subtitle="Every platform-level action, and who performed it."
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : !entries?.length ? (
        <EmptyState
          icon={ScrollText}
          title="Nothing logged yet"
          description="Suspending an account or changing a subscription will show up here."
        />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              {entries.map((e) => (
                <div key={e.id} className="flex items-start gap-3 rounded-xl border p-3.5">
                  <Badge variant="outline" className="mt-0.5 shrink-0 font-mono text-[11px]">
                    {e.action}
                  </Badge>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{e.admin_email ?? "Unknown"}</span>
                      {e.target_org && (
                        <span className="text-muted-foreground">
                          {" "}
                          · org {String(e.target_org).slice(0, 8)}
                        </span>
                      )}
                    </p>
                    {e.detail && (
                      <pre className="mt-1 overflow-x-auto rounded-lg bg-secondary/50 p-2 text-[11px] text-muted-foreground">
                        {JSON.stringify(e.detail)}
                      </pre>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {relativeTime(e.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
