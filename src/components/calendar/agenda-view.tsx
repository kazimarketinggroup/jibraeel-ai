"use client";

import { format, isToday, isTomorrow } from "date-fns";
import { motion } from "framer-motion";
import {
  CalendarDays,
  FileText,
  Link2,
  ListChecks,
  MapPin,
  Users,
  Video,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { AvatarStack } from "@/components/shared/avatar-stack";
import { formatEventTime, groupByDay, isUrl } from "@/lib/calendar-utils";
import { EVENT_TYPE_META, type CalendarEvent, type EventType } from "@/lib/types";
import { EASE, cn } from "@/lib/utils";

const typeIcon: Record<EventType, typeof CalendarDays> = {
  meeting: Users,
  task_due: ListChecks,
  invoice_due: FileText,
  custom: CalendarDays,
};

export function AgendaView({
  events,
  emptyLabel = "No events this period",
  onSelectEvent,
}: {
  events: CalendarEvent[];
  emptyLabel?: string;
  onSelectEvent: (event: CalendarEvent) => void;
}) {
  const groups = groupByDay(events);

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title={emptyLabel}
        description="Nothing scheduled here. Create an event or jump to another period."
      />
    );
  }

  return (
    <div className="space-y-7">
      {groups.map(([dayKey, dayEvents], gi) => {
        const day = new Date(dayKey);
        return (
          <motion.div
            key={dayKey}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE, delay: gi * 0.04 }}
          >
            <div className="mb-3 flex items-center gap-3">
              <span
                className={cn(
                  "flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border",
                  isToday(day) ? "border-foreground bg-foreground text-background" : "bg-card"
                )}
              >
                <span className="text-[9px] font-medium uppercase tracking-wide opacity-70">
                  {format(day, "MMM")}
                </span>
                <span className="text-sm font-semibold leading-none tabular-nums">
                  {format(day, "d")}
                </span>
              </span>
              <div>
                <h3 className="font-display text-sm font-semibold">
                  {isToday(day)
                    ? "Today"
                    : isTomorrow(day)
                    ? "Tomorrow"
                    : format(day, "EEEE")}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {format(day, "MMMM d, yyyy")} · {dayEvents.length}{" "}
                  {dayEvents.length === 1 ? "event" : "events"}
                </p>
              </div>
              <span className="ml-2 h-px flex-1 bg-border" />
            </div>

            <div className="space-y-2">
              {dayEvents.map((event) => (
                <AgendaRow key={event.id} event={event} onClick={() => onSelectEvent(event)} />
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function AgendaRow({ event, onClick }: { event: CalendarEvent; onClick: () => void }) {
  const meta = EVENT_TYPE_META[event.type];
  const Icon = typeIcon[event.type];

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border border-l-[3px] bg-card p-3.5 text-left transition-all hover:translate-x-0.5 hover:shadow-soft",
        rowBorder[event.type]
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          meta.pill
        )}
      >
        <Icon className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-medium">{event.title}</span>
          <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)} />
          <span className="text-xs text-muted-foreground">{meta.label}</span>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="tabular-nums">{formatEventTime(event)}</span>
          {event.location && (
            <span className="inline-flex items-center gap-1">
              {isUrl(event.location) ? (
                <Video className="h-3 w-3" />
              ) : (
                <MapPin className="h-3 w-3" />
              )}
              <span className="max-w-[220px] truncate">
                {isUrl(event.location) ? "Video call" : event.location}
              </span>
            </span>
          )}
          <LinkedChip event={event} />
        </div>
      </div>

      {!!event.attendees?.length && (
        <AvatarStack
          members={event.attendees.map((a) => ({
            id: a.id,
            name: a.name,
            avatarUrl: a.avatarUrl,
          }))}
          size="sm"
          max={3}
          className="hidden shrink-0 sm:flex"
        />
      )}
    </button>
  );
}

/** Static left-accent classes per event type. */
const rowBorder: Record<EventType, string> = {
  meeting: "border-l-muted-foreground",
  task_due: "border-l-warning",
  invoice_due: "border-l-danger",
  custom: "border-l-info",
};

/** Small "linked entity" chip, e.g. 🔗 Deal / Task / Invoice. */
export function LinkedChip({ event }: { event: CalendarEvent }) {
  const label = event.linkedTaskId
    ? "Task"
    : event.linkedInvoiceId
    ? "Invoice"
    : event.linkedDealId
    ? "Deal"
    : null;
  if (!label) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium">
      <Link2 className="h-3 w-3" />
      {label}
    </span>
  );
}
