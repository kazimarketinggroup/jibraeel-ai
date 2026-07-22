"use client";

import Link from "next/link";
import { format, isToday, isTomorrow } from "date-fns";
import { ArrowRight, CalendarDays, FileText, ListChecks, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useUpcomingEvents } from "@/hooks/use-events";
import { formatEventTime } from "@/lib/calendar-utils";
import { EVENT_TYPE_META, type EventType } from "@/lib/types";
import { cn } from "@/lib/utils";

const typeIcon: Record<EventType, typeof CalendarDays> = {
  meeting: Users,
  task_due: ListChecks,
  invoice_due: FileText,
  custom: CalendarDays,
};

/** Compact "what's next" list for the dashboard. */
export function UpcomingWidget() {
  const { data: events, isLoading } = useUpcomingEvents(5);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Upcoming</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">Your next few events</p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/calendar">
            View calendar <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nothing scheduled. Enjoy the quiet.
          </p>
        ) : (
          <div className="space-y-1">
            {events.map((event) => {
              const meta = EVENT_TYPE_META[event.type];
              const Icon = typeIcon[event.type];
              const day = new Date(event.startTime);
              return (
                <Link
                  key={event.id}
                  href="/calendar"
                  className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-accent/50"
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      meta.pill
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{event.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {isToday(day)
                        ? "Today"
                        : isTomorrow(day)
                        ? "Tomorrow"
                        : format(day, "EEE, MMM d")}
                      {" · "}
                      {formatEventTime(event)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
