"use client";

import {
  Calendar,
  CreditCard,
  Github,
  Mail,
  MessageSquare,
  Table,
  Video,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useIntegrations, useSetIntegration } from "@/hooks/use-integrations";
import { useRole } from "@/hooks/use-role";
import { dateLabel } from "@/lib/format";

// The catalogue of integrations the app knows about. Connection STATE lives in
// the database; this is just what's on offer.
interface Provider {
  key: string;
  name: string;
  description: string;
  icon: LucideIcon;
  category: string;
}

const PROVIDERS: Provider[] = [
  { key: "slack", name: "Slack", description: "Post deal, task and invoice updates to a channel.", icon: MessageSquare, category: "Communication" },
  { key: "google-calendar", name: "Google Calendar", description: "Sync due dates and meetings both ways.", icon: Calendar, category: "Productivity" },
  { key: "gmail", name: "Gmail", description: "Send invoices and proposals from your own inbox.", icon: Mail, category: "Communication" },
  { key: "zoom", name: "Zoom", description: "Attach meeting links to deals and events.", icon: Video, category: "Communication" },
  { key: "stripe", name: "Stripe", description: "Collect invoice payments and manage billing.", icon: CreditCard, category: "Finance" },
  { key: "github", name: "GitHub", description: "Link projects and tasks to issues and PRs.", icon: Github, category: "Developer" },
  { key: "sheets", name: "Google Sheets", description: "Export deals and invoices to a spreadsheet.", icon: Table, category: "Productivity" },
];

export default function IntegrationsPage() {
  const { isAdmin } = useRole();
  const { data: connections, isLoading } = useIntegrations();
  const setIntegration = useSetIntegration();

  const byKey = new Map((connections ?? []).map((c) => [c.provider, c]));
  const connectedCount = (connections ?? []).filter((c) => c.connected).length;

  function toggle(p: Provider, connect: boolean) {
    setIntegration.mutate(
      { provider: p.key, connected: connect },
      {
        onSuccess: () =>
          connect
            ? toast.success(`${p.name} connected`, {
                description: "Live sync activates once the provider is configured for your workspace.",
              })
            : toast.success(`${p.name} disconnected`),
        onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update"),
      }
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        subtitle={`Connect Jibraeel.ai to the tools you already use. ${connectedCount} connected.`}
      />

      {!isAdmin && (
        <RoleLockedBanner message="Read-only — only admins can connect or disconnect integrations." />
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36" />)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROVIDERS.map((p) => {
            const conn = byKey.get(p.key);
            const connected = !!conn?.connected;
            const Icon = p.icon;
            return (
              <Card key={p.key} className="flex flex-col p-5">
                <div className="flex items-start justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary">
                    <Icon className="h-5 w-5" />
                  </span>
                  {connected ? (
                    <Badge variant="success">Connected</Badge>
                  ) : (
                    <Badge variant="muted">{p.category}</Badge>
                  )}
                </div>
                <h3 className="mt-3 font-semibold">{p.name}</h3>
                <p className="mt-1 flex-1 text-sm text-muted-foreground">{p.description}</p>
                {connected && conn && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Connected {dateLabel(conn.connectedAt)}
                  </p>
                )}
                {isAdmin && (
                  <div className="mt-4">
                    {connected ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        disabled={setIntegration.isPending}
                        onClick={() => toggle(p, false)}
                      >
                        Disconnect
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="w-full"
                        disabled={setIntegration.isPending}
                        onClick={() => toggle(p, true)}
                      >
                        Connect
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
