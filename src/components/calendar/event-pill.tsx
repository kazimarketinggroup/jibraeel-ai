"use client";

import { format } from "date-fns";
import { EVENT_TYPE_META, type CalendarEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Compact single-line event chip used inside month-grid day cells. */
export function EventPill({
  event,
  onClick,
}: {
  event: CalendarEvent;
  onClick: (e: React.MouseEvent) => void;
}) {
  const meta = EVENT_TYPE_META[event.type];

  // All-day items (due dates) read better as a filled chip; timed meetings
  // stay light so the grid doesn't get noisy.
  return (
    <button
      onClick={onClick}
      title={event.title}
      className={cn(
        "flex w-full items-center gap-1.5 rounded-md py-1 pl-1.5 pr-1.5 text-left text-[11px] leading-tight transition-all hover:translate-x-px",
        event.allDay
          ? cn(meta.pill, "hover:brightness-95")
          : "border-l-2 bg-secondary/50 hover:bg-accent",
        !event.allDay && borderColor[event.type]
      )}
    >
      {event.allDay ? (
        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)} />
      ) : (
        <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
          {format(new Date(event.startTime), "h:mm")}
        </span>
      )}
      <span className="truncate font-medium">{event.title}</span>
    </button>
  );
}

/** Left accent border per event type (static classes for Tailwind). */
const borderColor: Record<string, string> = {
  meeting: "border-l-muted-foreground",
  task_due: "border-l-warning",
  invoice_due: "border-l-danger",
  custom: "border-l-info",
};

/** Legend row shown in the calendar header. */
export function EventTypeLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground/70">
        Legend
      </span>
      {(Object.keys(EVENT_TYPE_META) as (keyof typeof EVENT_TYPE_META)[]).map((type) => (
        <span key={type} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className={cn("h-2 w-2 rounded-full", EVENT_TYPE_META[type].dot)} />
          {EVENT_TYPE_META[type].label}
        </span>
      ))}
    </div>
  );
}
