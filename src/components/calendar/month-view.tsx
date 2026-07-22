"use client";

import { format, isSameMonth, isToday, isWeekend } from "date-fns";
import { Plus } from "lucide-react";
import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { EventPill } from "./event-pill";
import { eventsOnDay, monthGridDays } from "@/lib/calendar-utils";
import type { CalendarEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_VISIBLE = 3;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthView({
  cursor,
  events,
  onSelectEvent,
  onSelectDay,
}: {
  cursor: Date;
  events: CalendarEvent[];
  onSelectEvent: (event: CalendarEvent) => void;
  onSelectDay: (day: Date) => void;
}) {
  const days = monthGridDays(cursor);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      {/* weekday header */}
      <div className="grid grid-cols-7 border-b bg-secondary/30">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            <span className="hidden sm:inline">{d}</span>
            <span className="sm:hidden">{d.charAt(0)}</span>
          </div>
        ))}
      </div>

      {/* day grid */}
      <div className="grid grid-cols-7">
        {days.map((day, i) => (
          <DayCell
            key={day.toISOString()}
            day={day}
            cursor={cursor}
            events={eventsOnDay(events, day)}
            isLastCol={(i + 1) % 7 === 0}
            isLastRow={i >= days.length - 7}
            onSelectEvent={onSelectEvent}
            onSelectDay={onSelectDay}
          />
        ))}
      </div>
    </div>
  );
}

function DayCell({
  day,
  cursor,
  events,
  isLastCol,
  isLastRow,
  onSelectEvent,
  onSelectDay,
}: {
  day: Date;
  cursor: Date;
  events: CalendarEvent[];
  isLastCol: boolean;
  isLastRow: boolean;
  onSelectEvent: (event: CalendarEvent) => void;
  onSelectDay: (day: Date) => void;
}) {
  const [overflowOpen, setOverflowOpen] = useState(false);
  const inMonth = isSameMonth(day, cursor);
  const today = isToday(day);
  const visible = events.slice(0, MAX_VISIBLE);
  const hidden = events.length - visible.length;

  return (
    <div
      onClick={() => onSelectDay(day)}
      className={cn(
        "group/cell relative min-h-[108px] cursor-pointer p-1.5 transition-colors sm:min-h-[132px]",
        !isLastCol && "border-r",
        !isLastRow && "border-b",
        !inMonth && "bg-secondary/40",
        isWeekend(day) && inMonth && "bg-secondary/15",
        "hover:bg-accent/30"
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1">
        <span
          className={cn(
            "flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs tabular-nums transition-colors",
            today && "bg-foreground font-semibold text-background",
            !today && inMonth && "font-medium text-foreground",
            !today && !inMonth && "text-muted-foreground/45"
          )}
        >
          {format(day, "d")}
        </span>

        {/* quick-add appears on hover */}
        <span className="flex h-5 w-5 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover/cell:opacity-100">
          <Plus className="h-3.5 w-3.5" />
        </span>
      </div>

      <div className="space-y-0.5">
        {visible.map((event) => (
          <EventPill
            key={event.id}
            event={event}
            onClick={(e) => {
              e.stopPropagation();
              onSelectEvent(event);
            }}
          />
        ))}

        {hidden > 0 && (
          <Popover open={overflowOpen} onOpenChange={setOverflowOpen}>
            <PopoverTrigger asChild>
              <button
                onClick={(e) => e.stopPropagation()}
                className="w-full rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                +{hidden} more
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-64 p-2"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="px-1.5 pb-1.5 text-xs font-medium text-muted-foreground">
                {format(day, "EEEE, MMM d")}
              </p>
              <div className="max-h-64 space-y-0.5 overflow-y-auto">
                {events.map((event) => (
                  <EventPill
                    key={event.id}
                    event={event}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOverflowOpen(false);
                      onSelectEvent(event);
                    }}
                  />
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
}
