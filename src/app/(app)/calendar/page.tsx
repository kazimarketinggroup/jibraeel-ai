"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MonthView } from "@/components/calendar/month-view";
import { TimeGridView } from "@/components/calendar/time-grid-view";
import { AgendaView } from "@/components/calendar/agenda-view";
import { EventDetailSheet } from "@/components/calendar/event-detail-sheet";
import { EventFormDialog } from "@/components/calendar/event-form-dialog";
import { GoogleConnectBanner } from "@/components/calendar/google-connect";
import { EventTypeLegend } from "@/components/calendar/event-pill";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEvents } from "@/hooks/use-events";
import { eventsInRange, type CalendarView } from "@/lib/calendar-utils";
import type { CalendarEvent } from "@/lib/types";
import { EASE, cn } from "@/lib/utils";

const VIEWS: { id: CalendarView; label: string }[] = [
  { id: "month", label: "Month" },
  { id: "week", label: "Week" },
  { id: "day", label: "Day" },
  { id: "agenda", label: "Agenda" },
];

export default function CalendarPage() {
  const { data: events, isLoading } = useEvents();

  const [view, setView] = useState<CalendarView>("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [direction, setDirection] = useState(1);
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | undefined>();
  const [formDate, setFormDate] = useState<Date | undefined>();

  // On small screens the grid views are unusable — start in Agenda instead.
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setView("agenda");
    }
  }, []);

  /** The window of time the current view covers. */
  const range = useMemo(() => {
    switch (view) {
      case "month":
        return { from: startOfMonth(cursor), to: endOfMonth(cursor) };
      case "week":
        return { from: startOfWeek(cursor), to: endOfWeek(cursor) };
      case "day":
        return { from: cursor, to: cursor };
      case "agenda":
        // Agenda looks ahead a month from the cursor.
        return { from: cursor, to: addDays(cursor, 30) };
    }
  }, [view, cursor]);

  const visibleEvents = useMemo(
    () => eventsInRange(events ?? [], range.from, range.to),
    [events, range]
  );

  const meetingCount = visibleEvents.filter((e) => e.type === "meeting").length;
  const dueCount = visibleEvents.filter(
    (e) => e.type === "task_due" || e.type === "invoice_due"
  ).length;

  const heading = useMemo(() => {
    switch (view) {
      case "month":
        return format(cursor, "MMMM yyyy");
      case "week": {
        const s = startOfWeek(cursor);
        const e = endOfWeek(cursor);
        const sameMonth = s.getMonth() === e.getMonth();
        return sameMonth
          ? `${format(s, "MMM d")} – ${format(e, "d, yyyy")}`
          : `${format(s, "MMM d")} – ${format(e, "MMM d, yyyy")}`;
      }
      case "day":
        return format(cursor, "EEEE, MMMM d, yyyy");
      case "agenda":
        return `${format(range.from, "MMM d")} – ${format(range.to, "MMM d, yyyy")}`;
    }
  }, [view, cursor, range]);

  function shift(by: number) {
    setDirection(by);
    setCursor((c) => {
      if (view === "month") return by > 0 ? addMonths(c, 1) : subMonths(c, 1);
      if (view === "week") return by > 0 ? addDays(c, 7) : subDays(c, 7);
      if (view === "day") return by > 0 ? addDays(c, 1) : subDays(c, 1);
      return by > 0 ? addDays(c, 30) : subDays(c, 30);
    });
  }

  function openEvent(event: CalendarEvent) {
    setSelected(event);
    setSheetOpen(true);
  }
  function openCreate(date?: Date) {
    setEditing(undefined);
    setFormDate(date);
    setFormOpen(true);
  }
  function openEdit(event: CalendarEvent) {
    setEditing(event);
    setFormDate(undefined);
    setSheetOpen(false);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        subtitle="Meetings, task due dates, and invoice due dates — all in one place."
        action={
          <Button onClick={() => openCreate()}>
            <Plus className="h-4 w-4" /> New Event
          </Button>
        }
      />

      <GoogleConnectBanner />

      {/* toolbar */}
      <div className="rounded-2xl border bg-card p-4 shadow-soft">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          {/* left: navigation + heading */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border p-0.5">
              <button
                onClick={() => shift(-1)}
                aria-label="Previous"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  setDirection(1);
                  setCursor(new Date());
                }}
                className="px-3 text-sm font-medium transition-colors hover:text-foreground"
              >
                Today
              </button>
              <button
                onClick={() => shift(1)}
                aria-label="Next"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div>
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] sm:text-[26px]">
                {heading}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {visibleEvents.length} {visibleEvents.length === 1 ? "event" : "events"}
                {meetingCount > 0 && ` · ${meetingCount} meeting${meetingCount === 1 ? "" : "s"}`}
                {dueCount > 0 && ` · ${dueCount} due`}
              </p>
            </div>
          </div>

          {/* right: view toggle */}
          <div className="inline-flex items-center self-start rounded-full bg-secondary p-1 xl:self-auto">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={cn(
                  "relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                  view === v.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {view === v.id && (
                  <motion.span
                    layoutId="calendar-view-pill"
                    className="absolute inset-0 rounded-full bg-card shadow-sm"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative z-10">{v.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 border-t pt-3.5">
          <EventTypeLegend />
        </div>
      </div>

      {/* view body */}
      {isLoading ? (
        <CalendarSkeleton view={view} />
      ) : (
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={`${view}-${cursor.toISOString()}`}
            custom={direction}
            initial={{ opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -24 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            {view === "month" && (
              <MonthView
                cursor={cursor}
                events={events ?? []}
                onSelectEvent={openEvent}
                onSelectDay={(day) => openCreate(day)}
              />
            )}
            {view === "week" && (
              <TimeGridView
                cursor={cursor}
                events={events ?? []}
                days={7}
                onSelectEvent={openEvent}
              />
            )}
            {view === "day" && (
              <TimeGridView
                cursor={cursor}
                events={events ?? []}
                days={1}
                onSelectEvent={openEvent}
              />
            )}
            {view === "agenda" && (
              <AgendaView
                events={visibleEvents}
                emptyLabel="No events this period"
                onSelectEvent={openEvent}
              />
            )}
          </motion.div>
        </AnimatePresence>
      )}

      <EventDetailSheet
        event={selected}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onEdit={openEdit}
      />
      <EventFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        event={editing}
        defaultDate={formDate}
      />
    </div>
  );
}

function CalendarSkeleton({ view }: { view: CalendarView }) {
  if (view === "agenda") {
    return (
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl border">
      <div className="grid grid-cols-7 border-b">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="px-2 py-2.5">
            <Skeleton className="mx-auto h-3 w-8" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {Array.from({ length: 35 }).map((_, i) => (
          <div key={i} className="min-h-[104px] border-b border-r p-2 sm:min-h-[124px]">
            <Skeleton className="mb-2 h-5 w-5 rounded-full" />
            {i % 3 === 0 && <Skeleton className="mb-1 h-4 w-full" />}
            {i % 4 === 0 && <Skeleton className="h-4 w-3/4" />}
          </div>
        ))}
      </div>
    </div>
  );
}
