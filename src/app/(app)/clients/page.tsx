"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  Globe,
  Mail,
  MapPin,
  MoreHorizontal,
  Phone,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { ClientFormDialog } from "@/components/clients/client-form-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { RequireRole } from "@/components/shared/require-role";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useClients, useDeleteClient } from "@/hooks/use-clients";
import { useInvoices } from "@/hooks/use-invoices";
import { useTasks } from "@/hooks/use-tasks";
import { useRole } from "@/hooks/use-role";
import { memberName } from "@/lib/lookups";
import type { Client, ClientStatus } from "@/lib/types";
import { invoiceTotal } from "@/lib/types";
import { formatCurrency, cn } from "@/lib/utils";

const statusMeta: Record<ClientStatus, { label: string; variant: "success" | "info" | "muted" }> = {
  active: { label: "Active", variant: "success" },
  prospect: { label: "Prospect", variant: "info" },
  archived: { label: "Archived", variant: "muted" },
};

export default function ClientsPage() {
  const { isAdmin } = useRole();
  const { data: clients, isLoading } = useClients();
  const { data: invoices } = useInvoices();
  const { data: tasks } = useTasks();
  const deleteClient = useDeleteClient();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ClientStatus | "all">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Client | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  const filtered = useMemo(() => {
    let list = clients ?? [];
    if (statusFilter !== "all") list = list.filter((c) => c.status === statusFilter);
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (c) =>
          c.companyName.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
      );
    }
    return list;
  }, [clients, query, statusFilter]);

  const counts = useMemo(
    () => ({
      all: clients?.length ?? 0,
      active: clients?.filter((c) => c.status === "active").length ?? 0,
      prospect: clients?.filter((c) => c.status === "prospect").length ?? 0,
      archived: clients?.filter((c) => c.status === "archived").length ?? 0,
    }),
    [clients]
  );

  /** Billed to date + open task count give each client useful context. */
  function clientStats(clientId: string) {
    const cInvoices = invoices?.filter((i) => i.clientId === clientId) ?? [];
    const billed = cInvoices.reduce((s, i) => s + invoiceTotal(i), 0);
    const openTasks =
      tasks?.filter((t) => t.clientId === clientId && t.status !== "done").length ?? 0;
    return { billed, openTasks, invoiceCount: cInvoices.length };
  }

  function openCreate() {
    setEditing(undefined);
    setFormOpen(true);
  }
  function openEdit(client: Client) {
    setEditing(client);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        subtitle="Everyone you do business with, in one place."
        action={
          <RequireRole allow={["admin"]}>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> New client
            </Button>
          </RequireRole>
        }
      />

      {/* search + filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company, contact, or email..."
            className="h-11 w-full rounded-full border border-input bg-secondary/50 pl-10 pr-4 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "active", "prospect", "archived"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                statusFilter === s ? "border-foreground bg-secondary" : "hover:bg-accent/50"
              )}
            >
              {s}
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
                {counts[s]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={query || statusFilter !== "all" ? "No clients match" : "No clients yet"}
          description={
            query || statusFilter !== "all"
              ? "Try a different search or filter."
              : "Add your first client to link deals, tasks, and invoices to them."
          }
          action={
            isAdmin && !query && statusFilter === "all" ? (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" /> New client
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((client) => {
            const stats = clientStats(client.id);
            const meta = statusMeta[client.status];
            return (
              <Card key={client.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-sm font-semibold">
                      {client.companyName.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{client.companyName}</p>
                      <p className="truncate text-sm text-muted-foreground">{client.name}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                    <RequireRole allow={["admin"]}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent"
                            aria-label={`Actions for ${client.companyName}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(client)}>Edit</DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <a href={`mailto:${client.email}`}>Send email</a>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeleteTarget(client)}
                          >
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </RequireRole>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  <InfoLine icon={Mail} value={client.email} href={`mailto:${client.email}`} />
                  {client.phone && <InfoLine icon={Phone} value={client.phone} href={`tel:${client.phone}`} />}
                  {client.website && (
                    <InfoLine
                      icon={Globe}
                      value={client.website}
                      href={`https://${client.website.replace(/^https?:\/\//, "")}`}
                      external
                    />
                  )}
                  {client.address && <InfoLine icon={MapPin} value={client.address} />}
                </div>

                {client.notes && (
                  <p className="mt-3 line-clamp-2 rounded-lg bg-secondary/50 p-2.5 text-xs text-muted-foreground">
                    {client.notes}
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                  <span className="tabular-nums">
                    {formatCurrency(stats.billed)} billed · {stats.openTasks} open
                  </span>
                  {client.ownerId && (
                    <span className="flex items-center gap-1.5">
                      <MemberAvatar member={{ name: memberName(client.ownerId) }} size="sm" />
                      {memberName(client.ownerId).split(" ")[0]}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ClientFormDialog open={formOpen} onOpenChange={setFormOpen} client={editing} />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete client?"
        description={`${deleteTarget?.companyName} will be removed. Linked deals, tasks, and invoices stay, but lose their client link.`}
        confirmLabel="Delete client"
        onConfirm={() =>
          deleteTarget &&
          deleteClient.mutate(deleteTarget.id, {
            onSuccess: () => toast.success("Client deleted"),
          })
        }
      />
    </div>
  );
}

function InfoLine({
  icon: Icon,
  value,
  href,
  external,
}: {
  icon: typeof Mail;
  value: string;
  href?: string;
  external?: boolean;
}) {
  const content = (
    <>
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{value}</span>
    </>
  );
  if (!href) {
    return <div className="flex items-center gap-2 text-muted-foreground">{content}</div>;
  }
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className="flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
    >
      {content}
    </a>
  );
}
