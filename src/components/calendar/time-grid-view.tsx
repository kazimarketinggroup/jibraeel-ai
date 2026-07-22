"use client";

import { format, isToday, isWeekend } from "date-fns";
import { useEffect, useState } from "react";
import {
  DAY_END_HOUR,
  DAY_START_HOUR,
  HOUR_HEIGHT,
  HOURS,
  durationMinutes,
  eventsOnDay,
  minutesFromMidnight,
  weekDays,
} from "@/lib/calendar-utils";
import { EVENT_TYPE_META, type CalendarEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Hourly time grid for the week and day views. All-day items (task and
 * invoice due dates) sit in a strip above the grid rather than being forced
 * into an hour slot.
 */
export function TimeGridView({
  cursor,
  events,
  days: dayCount,
  onSelectEvent,
}: {
  cursor: Date;
  events: CalendarEvent[];
  /** 7 for the week view, 1 for the day view. */
  days: 1 | 7;
  onSelectEvent: (event: CalendarEvent) => void;
}) {
  const days = dayCount === 7 ? weekDays(cursor) : [cursor];
  const perDay = days.map((d) => eventsOnDay(events, d));
  const hasAllDay = perDay.some((list) => list.some((e) => e.allDay));

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      {/* day headers */}
      <div
        className="grid border-b bg-secondary/30"
        style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div className="border-r" />
        {days.map((day) => (
          <div
            key={day.toISOString()}
            className={cn(
              "border-r px-2 py-3 text-center last:border-r-0",
              isToday(day) && "bg-card"
            )}
          >
            <p
              className={cn(
                "text-[11px] font-semibold uppercase tracking-[0.08em]",
                isToday(day) ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {format(day, "EEE")}
            </p>
            <p
              className={cn(
                "mx-auto mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm tabular-nums",
                isToday(day) ? "bg-foreground font-semibold text-background" : "font-medium"
              )}
            >
              {format(day, "d")}
            </p>
          </div>
        ))}
      </div>

      {/* all-day strip */}
      {hasAllDay && (
        <div
          className="grid border-b bg-secondary/20"
          style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}
        >
          <div className="flex items-start justify-end border-r px-2 py-2">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              All day
            </span>
          </div>
          {perDay.map((list, i) => (
            <div key={i} className="space-y-1 border-r p-1.5 last:border-r-0">
              {list
                .filter((e) => e.allDay)
                .map((event) => {
                  const meta = EVENT_TYPE_META[event.type];
                  return (
                    <button
                      key={event.id}
                      onClick={() => onSelectEvent(event)}
                      title={event.title}
                      className={cn(
                        "flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] transition-opacity hover:opacity-80",
                        meta.pill
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)} />
                      <span className="truncate">{event.title}</span>
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      )}

      {/* hourly grid */}
      <div className="max-h-[640px] overflow-y-auto">
        <div
          className="grid"
          style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}
        >
          {/* hour labels */}
          <div className="border-r">
            {HOURS.map((h) => (
              <div
                key={h}
                style={{ height: HOUR_HEIGHT }}
                className="relative border-b last:border-b-0"
              >
                <span className="absolute -top-2 right-2 text-[10px] tabular-nums text-muted-foreground">
                  {format(new Date().setHours(h, 0, 0, 0), "h a")}
                </span>
              </div>
            ))}
          </div>

          {/* day columns */}
          {perDay.map((list, i) => (
            <div
              key={i}
              className={cn(
                "relative border-r last:border-r-0",
                isWeekend(days[i]) && "bg-secondary/10"
              )}
            >
              {HOURS.map((h) => (
                <div key={h} style={{ height: HOUR_HEIGHT }} className="border-b last:border-b-0" />
              ))}

              {isToday(days[i]) && <CurrentTimeLine />}

              {list
                .filter((e) => !e.allDay)
                .map((event) => (
                  <TimedEventBlock key={event.id} event={event} onClick={() => onSelectEvent(event)} />
                ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Live "now" indicator, the way Google/Fantastical show it. */
function CurrentTimeLine() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const minutes = now.getHours() * 60 + now.getMinutes();
  const top = ((minutes - DAY_START_HOUR * 60) / 60) * HOUR_HEIGHT;

  // Outside the rendered window — don't draw it.
  if (top < 0 || minutes > DAY_END_HOUR * 60 + 60) return null;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
      style={{ top }}
      aria-hidden
    >
      <span className="h-2 w-2 -translate-x-1/2 rounded-full bg-danger" />
      <span className="h-px flex-1 bg-danger" />
    </div>
  );
}

function TimedEventBlock({
  event,
  onClick,
}: {
  event: CalendarEvent;
  onClick: () => void;
}) {
  const meta = EVENT_TYPE_META[event.type];
  const startMin = minutesFromMidnight(event.startTime);
  const gridStartMin = DAY_START_HOUR * 60;
  const top = ((startMin - gridStartMin) / 60) * HOUR_HEIGHT;
  const height = Math.max(22, (durationMinutes(event) / 60) * HOUR_HEIGHT - 2);

  // Events outside the visible window are clamped to the edges.
  if (top + height < 0) return null;

  return (
    <button
      onClick={onClick}
      title={event.title}
      style={{ top: Math.max(0, top), height }}
      className={cn(
        "absolute inset-x-1 z-10 overflow-hidden rounded-lg border border-l-[3px] px-2 py-1 text-left shadow-sm transition-all hover:z-20 hover:shadow-soft",
        meta.pill,
        blockBorder[event.type]
      )}
    >
      <span className="block truncate text-[11px] font-semibold leading-tight">{event.title}</span>
      {height > 34 && (
        <span className="block truncate text-[10px] opacity-75">
          {format(new Date(event.startTime), "h:mm a")}
          {event.endTime && ` – ${format(new Date(event.endTime), "h:mm a")}`}
        </span>
      )}
    </button>
  );
}

/** Static border classes so Tailwind keeps them. */
const blockBorder: Record<string, string> = {
  meeting: "border-border border-l-muted-foreground",
  task_due: "border-warning/20 border-l-warning",
  invoice_due: "border-danger/20 border-l-danger",
  custom: "border-info/20 border-l-info",
};
