"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  DollarSign,
  KanbanSquare,
  LayoutList,
  Layers,
  Plus,
  Search,
  Target,
  TrendingUp,
} from "lucide-react";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/shared/page-header";
import { KanbanBoard } from "@/components/deals/kanban-board";
import { DealDetailSheet } from "@/components/deals/deal-detail-sheet";
import { DealFormDialog } from "@/components/deals/deal-form-dialog";
import { DataTable } from "@/components/shared/data-table";
import { DealStageBadge } from "@/components/shared/status-badge";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { EmptyState } from "@/components/shared/empty-state";
import { RequireRole } from "@/components/shared/require-role";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeals } from "@/hooks/use-deals";
import { useRole } from "@/hooks/use-role";
import { memberName } from "@/lib/lookups";
import { DEAL_STAGES, type Deal, type DealStage } from "@/lib/types";
import { daysBetween } from "@/lib/format";
import { formatCurrency, formatCompact, cn } from "@/lib/utils";

// Stage dot colors for the legend + chips
const stageDot: Record<DealStage, string> = {
  lead: "bg-muted-foreground",
  qualified: "bg-info",
  proposal: "bg-brand",
  negotiation: "bg-warning",
  won: "bg-success",
  lost: "bg-danger",
};

const PAGE_SIZE = 6;

export default function DealsPage() {
  const { isAdmin, isEmployee, currentUser } = useRole();
  const { data: deals, isLoading } = useDeals();
  const [view, setView] = useState<"board" | "list">("list");
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<DealStage | "all">("all");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Deal | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | undefined>();

  // Employees see only deals they own/are linked to (read-only).
  const scoped = useMemo(() => {
    let list = deals ?? [];
    if (isEmployee) list = list.filter((d) => d.ownerId === currentUser.id);
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (d) => d.title.toLowerCase().includes(q) || d.company.toLowerCase().includes(q)
      );
    }
    if (stageFilter !== "all") list = list.filter((d) => d.stage === stageFilter);
    return list;
  }, [deals, isEmployee, currentUser.id, query, stageFilter]);

  const allScoped = useMemo(() => {
    let list = deals ?? [];
    if (isEmployee) list = list.filter((d) => d.ownerId === currentUser.id);
    return list;
  }, [deals, isEmployee, currentUser.id]);

  // KPI metrics
  const activeDeals = allScoped.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const pipelineValue = activeDeals.reduce((s, d) => s + d.value, 0);
  const wonDeals = allScoped.filter((d) => d.stage === "won");
  const closedWon = wonDeals.reduce((s, d) => s + d.value, 0);
  const closedCount = allScoped.filter((d) => d.stage === "won" || d.stage === "lost").length;
  const winRate = closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0;

  const stageCounts = useMemo(() => {
    const map: Record<DealStage, number> = {
      lead: 0, qualified: 0, proposal: 0, negotiation: 0, won: 0, lost: 0,
    };
    allScoped.forEach((d) => (map[d.stage] += 1));
    return map;
  }, [allScoped]);

  const columns: ColumnDef<Deal>[] = [
    {
      accessorKey: "title",
      header: "Deal",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.title}</p>
          <p className="text-xs text-muted-foreground">{row.original.company}</p>
        </div>
      ),
    },
    {
      accessorKey: "value",
      header: "Value",
      cell: ({ row }) => (
        <span className="font-medium tabular-nums">{formatCurrency(row.original.value)}</span>
      ),
    },
    {
      accessorKey: "stage",
      header: "Stage",
      cell: ({ row }) => <DealStageBadge stage={row.original.stage} />,
    },
    {
      accessorKey: "ownerId",
      header: "Owner",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <MemberAvatar member={{ name: memberName(row.original.ownerId) }} size="sm" />
          <span className="text-sm">{memberName(row.original.ownerId)}</span>
        </div>
      ),
    },
  ];

  function openDeal(deal: Deal) {
    setSelected(deal);
    setSheetOpen(true);
  }
  function openCreate() {
    setEditingDeal(undefined);
    setFormOpen(true);
  }
  function openEdit(deal: Deal) {
    setEditingDeal(deal);
    setSheetOpen(false);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deals"
        subtitle={isEmployee ? "Deals you're linked to." : "Manage your sales pipeline."}
        action={
          <RequireRole allow={["admin"]}>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> New Deal
            </Button>
          </RequireRole>
        }
      />

      {/* KPI cards */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiTile icon={Layers} label="Active Deals" value={String(activeDeals.length)} sub={`${allScoped.length} total`} />
          <KpiTile icon={TrendingUp} label="Pipeline Value" value={formatCurrency(pipelineValue)} sub={`${activeDeals.length} active`} />
          <KpiTile icon={DollarSign} label="Closed Won" value={formatCurrency(closedWon)} sub="Revenue closed" />
          <KpiTile icon={Target} label="Win Rate" value={`${winRate}%`} sub="Conversion rate" />
        </div>
      )}

      {isEmployee && (
        <RoleLockedBanner message="Read-only view — you can browse deals you're linked to, but only admins can edit the pipeline." />
      )}

      {/* controls: search + legend + view toggle */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
            placeholder="Search by deal or company..."
            className="h-11 w-full rounded-full border border-input bg-secondary/50 pl-10 pr-4 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="flex items-center gap-4">
          {/* legend */}
          <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 xl:flex">
            {DEAL_STAGES.map((s) => (
              <span key={s.id} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <span className={cn("h-2 w-2 rounded-full", stageDot[s.id])} />
                {s.label}
              </span>
            ))}
          </div>

          <div className="inline-flex items-center rounded-full border bg-card p-1">
            <ViewToggle active={view === "list"} onClick={() => setView("list")} icon={LayoutList} />
            <ViewToggle active={view === "board"} onClick={() => setView("board")} icon={KanbanSquare} />
          </div>
        </div>
      </div>

      {/* stage filter chips */}
      <div className="flex flex-wrap items-center gap-2">
        <FilterChip
          active={stageFilter === "all"}
          onClick={() => { setStageFilter("all"); setPage(0); }}
          label="All"
          count={allScoped.length}
          dot="bg-foreground"
        />
        {DEAL_STAGES.map((s) => (
          <FilterChip
            key={s.id}
            active={stageFilter === s.id}
            onClick={() => { setStageFilter(s.id); setPage(0); }}
            label={s.label}
            count={stageCounts[s.id]}
            dot={stageDot[s.id]}
          />
        ))}
      </div>

      {/* content */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
      ) : scoped.length === 0 ? (
        <EmptyState
          icon={KanbanSquare}
          title="No deals found"
          description={query || stageFilter !== "all" ? "Try adjusting your search or filters." : isAdmin ? "Create your first deal to start building your pipeline." : "You're not linked to any deals right now."}
          action={isAdmin && !query && stageFilter === "all" ? (
            <Button onClick={openCreate}><Plus className="h-4 w-4" /> New Deal</Button>
          ) : undefined}
        />
      ) : view === "board" ? (
        <KanbanBoard deals={scoped} draggable={isAdmin} onSelect={openDeal} />
      ) : (
        <GroupedList
          deals={scoped}
          page={page}
          onOpen={openDeal}
        />
      )}

      {/* pagination — only in list view when a single stage or all with many */}
      {view === "list" && scoped.length > PAGE_SIZE && (
        <Pagination
          total={Math.ceil(scoped.length / PAGE_SIZE)}
          page={page}
          onPage={setPage}
        />
      )}

      <DealDetailSheet deal={selected} open={sheetOpen} onOpenChange={setSheetOpen} onEdit={openEdit} />
      <DealFormDialog open={formOpen} onOpenChange={setFormOpen} deal={editingDeal} />
    </div>
  );
}

function KpiTile({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Layers;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className="mt-2 font-display text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
    </Card>
  );
}

function ViewToggle({
  active,
  onClick,
  icon: Icon,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof KanbanSquare;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-8 w-9 items-center justify-center rounded-full transition-colors",
        active ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
  dot,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  dot: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "border-foreground bg-secondary" : "border-border hover:bg-accent/50"
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", dot)} />
      {label}
      <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
        {count}
      </span>
    </button>
  );
}

/** Grouped-by-stage list matching the reference layout. */
function GroupedList({
  deals,
  page,
  onOpen,
}: {
  deals: Deal[];
  page: number;
  onOpen: (d: Deal) => void;
}) {
  const paged = deals.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  // Group the current page's deals by stage, preserving stage order.
  const groups = DEAL_STAGES.map((s) => ({
    stage: s,
    items: paged.filter((d) => d.stage === s.id),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-8">
      {groups.map((group) => {
        const total = group.items.reduce((sum, d) => sum + d.value, 0);
        return (
          <div key={group.stage.id}>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className={cn("h-2.5 w-2.5 rounded-full", stageDot[group.stage.id])} />
                <span className="font-semibold">{group.stage.label}</span>
                <span className="text-sm text-muted-foreground">{group.items.length} deals</span>
              </div>
              <span className="font-semibold tabular-nums">{formatCurrency(total)}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((deal, i) => (
                <DealListCard key={deal.id} deal={deal} index={i} onClick={() => onOpen(deal)} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DealListCard({
  deal,
  index,
  onClick,
}: {
  deal: Deal;
  index: number;
  onClick: () => void;
}) {
  const days = daysBetween(deal.stageEnteredAt);
  return (
    <motion.button
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClick}
      className="group flex flex-col rounded-2xl border bg-card p-4 text-left shadow-soft transition-shadow hover:shadow-soft-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium leading-snug">{deal.title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{deal.company}</p>
        </div>
        <span className="shrink-0 font-semibold tabular-nums">{formatCurrency(deal.value)}</span>
      </div>
      <div className="mt-4 flex items-center justify-between border-t pt-3">
        <div className="flex items-center gap-2">
          <MemberAvatar member={{ name: memberName(deal.ownerId) }} size="sm" />
          <span className="text-sm text-muted-foreground">{memberName(deal.ownerId)}</span>
        </div>
        <span className="text-xs text-muted-foreground">
          {days === 0 ? "Today" : `${days}d in stage`}
        </span>
      </div>
    </motion.button>
  );
}

function Pagination({
  total,
  page,
  onPage,
}: {
  total: number;
  page: number;
  onPage: (p: number) => void;
}) {
  return (
    <div className="flex items-center justify-center gap-2 pt-2">
      {Array.from({ length: total }).map((_, i) => (
        <button
          key={i}
          onClick={() => onPage(i)}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium tabular-nums transition-colors",
            i === page ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:bg-accent"
          )}
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
}
