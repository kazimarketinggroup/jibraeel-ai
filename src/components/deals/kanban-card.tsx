"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Clock } from "lucide-react";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import type { Deal } from "@/lib/types";
import { memberName } from "@/lib/lookups";
import { daysBetween } from "@/lib/format";
import { formatCurrency, cn } from "@/lib/utils";

export function KanbanCard({
  deal,
  draggable,
  onClick,
}: {
  deal: Deal;
  draggable: boolean;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    disabled: !draggable,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const days = daysBetween(deal.stageEnteredAt);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...(draggable ? listeners : {})}
      onClick={onClick}
      className={cn(
        "group cursor-pointer rounded-xl border bg-card p-3.5 shadow-sm transition-shadow hover:shadow-soft",
        draggable && "cursor-grab active:cursor-grabbing",
        isDragging && "opacity-40"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-snug">{deal.title}</p>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">{deal.company}</p>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-sm font-semibold tabular-nums">{formatCurrency(deal.value)}</span>
        <MemberAvatar member={{ name: memberName(deal.ownerId) }} size="sm" />
      </div>

      <div className="mt-2.5 flex items-center gap-1 text-[11px] text-muted-foreground">
        <Clock className="h-3 w-3" />
        {days === 0 ? "Today" : `${days}d in stage`}
      </div>
    </div>
  );
}
