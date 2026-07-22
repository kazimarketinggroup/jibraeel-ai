import {
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isWithinInterval,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { CalendarEvent } from "./types";

export type CalendarView = "month" | "week" | "day" | "agenda";

/** Days rendered by the month grid, including leading/trailing padding. */
export function monthGridDays(cursor: Date): Date[] {
  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(cursor)),
    end: endOfWeek(endOfMonth(cursor)),
  });
}

export function weekDays(cursor: Date): Date[] {
  return eachDayOfInterval({
    start: startOfWeek(cursor),
    end: endOfWeek(cursor),
  });
}

/** Events that fall on a given day, all-day items first, then by start time. */
export function eventsOnDay(events: CalendarEvent[], day: Date): CalendarEvent[] {
  return events
    .filter((e) => {
      const start = new Date(e.startTime);
      if (e.allDay) return isSameDay(start, day);
      // A timed event can span past midnight; treat it as occurring on any
      // day it overlaps.
      const end = e.endTime ? new Date(e.endTime) : start;
      return (
        isSameDay(start, day) ||
        isSameDay(end, day) ||
        isWithinInterval(day, { start: startOfDay(start), end: endOfDay(end) })
      );
    })
    .sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      return a.startTime.localeCompare(b.startTime);
    });
}

/** Events within [from, to], inclusive of the whole end day. */
export function eventsInRange(
  events: CalendarEvent[],
  from: Date,
  to: Date
): CalendarEvent[] {
  const start = startOfDay(from).getTime();
  const end = endOfDay(to).getTime();
  return events
    .filter((e) => {
      const s = new Date(e.startTime).getTime();
      const t = new Date(e.endTime ?? e.startTime).getTime();
      return t >= start && s <= end;
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/** Group events by calendar day, for the agenda view. */
export function groupByDay(events: CalendarEvent[]): [string, CalendarEvent[]][] {
  const map = new Map<string, CalendarEvent[]>();
  events.forEach((e) => {
    const key = format(new Date(e.startTime), "yyyy-MM-dd");
    const list = map.get(key) ?? [];
    list.push(e);
    map.set(key, list);
  });
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
}

export function formatEventTime(event: CalendarEvent): string {
  if (event.allDay) return "All day";
  const start = format(new Date(event.startTime), "h:mm a");
  if (!event.endTime) return start;
  return `${start} – ${format(new Date(event.endTime), "h:mm a")}`;
}

/** Duration in minutes, defaulting to a 30-minute block. */
export function durationMinutes(event: CalendarEvent): number {
  if (!event.endTime) return 30;
  const ms = new Date(event.endTime).getTime() - new Date(event.startTime).getTime();
  return Math.max(15, Math.round(ms / 60000));
}

/** Minutes from midnight — used to position blocks in the hourly grid. */
export function minutesFromMidnight(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

export function isUrl(value?: string): boolean {
  return !!value && /^https?:\/\//i.test(value);
}

/** Hours shown in the week/day grid. */
export const DAY_START_HOUR = 7;
export const DAY_END_HOUR = 20;
export const HOUR_HEIGHT = 56; // px

export const HOURS = Array.from(
  { length: DAY_END_HOUR - DAY_START_HOUR + 1 },
  (_, i) => DAY_START_HOUR + i
);
