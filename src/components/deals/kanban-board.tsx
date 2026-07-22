"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { useState } from "react";
import { KanbanCard } from "./kanban-card";
import { DEAL_STAGES, type Deal, type DealStage } from "@/lib/types";
import { useMoveDealStage } from "@/hooks/use-deals";
import { formatCompact, cn } from "@/lib/utils";

export function KanbanBoard({
  deals,
  draggable,
  onSelect,
}: {
  deals: Deal[];
  draggable: boolean;
  onSelect: (deal: Deal) => void;
}) {
  const move = useMoveDealStage();
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const activeDeal = deals.find((d) => d.id === activeId);

  function onDragStart(e: DragStartEvent) {
    setActiveId(e.active.id as string);
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const dealId = active.id as string;
    // `over` may be a column droppable id (a stage) or another card id
    const overStage = DEAL_STAGES.find((s) => s.id === over.id)?.id;
    const overCardStage = deals.find((d) => d.id === over.id)?.stage;
    const targetStage = overStage ?? overCardStage;
    const current = deals.find((d) => d.id === dealId);
    if (targetStage && current && current.stage !== targetStage) {
      move.mutate({ id: dealId, stage: targetStage });
    }
  }

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
        {DEAL_STAGES.map((stage) => (
          <Column
            key={stage.id}
            stage={stage.id}
            label={stage.label}
            deals={deals.filter((d) => d.stage === stage.id)}
            draggable={draggable}
            onSelect={onSelect}
          />
        ))}
      </div>
      <DragOverlay>
        {activeDeal ? (
          <div className="w-72 rotate-2">
            <KanbanCard deal={activeDeal} draggable={false} onClick={() => {}} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({
  stage,
  label,
  deals,
  draggable,
  onSelect,
}: {
  stage: DealStage;
  label: string;
  deals: Deal[];
  draggable: boolean;
  onSelect: (deal: Deal) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = deals.reduce((s, d) => s + d.value, 0);

  return (
    <div className="flex w-72 shrink-0 flex-col">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{label}</span>
          <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
            {deals.length}
          </span>
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">${formatCompact(total)}</span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-[120px] flex-1 flex-col gap-2.5 rounded-2xl border border-dashed p-2.5 transition-colors",
          isOver ? "border-foreground/40 bg-accent/40" : "border-border bg-secondary/20"
        )}
      >
        <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          {deals.map((deal) => (
            <KanbanCard key={deal.id} deal={deal} draggable={draggable} onClick={() => onSelect(deal)} />
          ))}
        </SortableContext>
        {deals.length === 0 && (
          <div className="flex flex-1 items-center justify-center py-6 text-xs text-muted-foreground">
            Drop deals here
          </div>
        )}
      </div>
    </div>
  );
}
