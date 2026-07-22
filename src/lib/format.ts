import { formatDistanceToNowStrict, format, isPast, isToday } from "date-fns";

export function relativeTime(iso: string) {
  return formatDistanceToNowStrict(new Date(iso), { addSuffix: true })
    .replace("minutes", "min")
    .replace("minute", "min")
    .replace(" seconds", "s")
    .replace(" second", "s")
    .replace(" hours", "h")
    .replace(" hour", "h")
    .replace(" days", "d")
    .replace(" day", "d");
}

export function dateLabel(iso: string) {
  return format(new Date(iso), "MMM d, yyyy");
}

export function shortDate(iso: string) {
  return format(new Date(iso), "MMM d");
}

export function dayGroupLabel(iso: string) {
  const d = new Date(iso);
  if (isToday(d)) return "Today";
  return format(d, "EEEE, MMM d");
}

export function isOverdue(iso?: string) {
  if (!iso) return false;
  const d = new Date(iso);
  return isPast(d) && !isToday(d);
}

export function isDueToday(iso?: string) {
  if (!iso) return false;
  return isToday(new Date(iso));
}

export function daysBetween(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}
