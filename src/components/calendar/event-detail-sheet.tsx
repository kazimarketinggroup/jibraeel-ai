"use client";

import Link from "next/link";
import { useState } from "react";
import { format } from "date-fns";
import {
  ArrowUpRight,
  CalendarDays,
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  Pencil,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useDeleteEvent } from "@/hooks/use-events";
import { formatEventTime, isUrl } from "@/lib/calendar-utils";
import { EVENT_TYPE_META, isSyncedEvent, type CalendarEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

export function EventDetailSheet({
  event,
  open,
  onOpenChange,
  onEdit,
}: {
  event: CalendarEvent | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onEdit: (event: CalendarEvent) => void;
}) {
  const del = useDeleteEvent();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!event) return null;

  const meta = EVENT_TYPE_META[event.type];
  const synced = isSyncedEvent(event);
  const syncedFrom = event.linkedTaskId ? "Task" : event.linkedInvoiceId ? "Invoice" : null;

  const linkHref = event.linkedTaskId
    ? `/tasks`
    : event.linkedInvoiceId
    ? `/invoices/${event.linkedInvoiceId}`
    : event.linkedDealId
    ? `/deals/${event.linkedDealId}`
    : null;
  const linkLabel = event.linkedTaskId
    ? "Open task"
    : event.linkedInvoiceId
    ? "Open invoice"
    : event.linkedDealId
    ? "Open deal"
    : null;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="overflow-y-auto p-0">
          <SheetHeader className="border-b p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5">
                <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
                {meta.label}
              </Badge>
              {synced && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  <Lock className="h-3 w-3" />
                  Synced from {syncedFrom}
                </span>
              )}
            </div>
            <SheetTitle className="text-xl">{event.title}</SheetTitle>

            {!synced && (
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={() => onEdit(event)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            )}
          </SheetHeader>

          <div className="space-y-5 p-6">
            <DetailRow icon={CalendarDays} label="Date">
              {format(new Date(event.startTime), "EEEE, MMMM d, yyyy")}
            </DetailRow>

            <DetailRow icon={Clock} label="Time">
              {formatEventTime(event)}
            </DetailRow>

            {event.location && (
              <DetailRow
                icon={isUrl(event.location) ? Video : MapPin}
                label={isUrl(event.location) ? "Meeting link" : "Location"}
              >
                {isUrl(event.location) ? (
                  <a
                    href={event.location}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-foreground underline underline-offset-2 hover:opacity-80"
                  >
                    Join meeting
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  event.location
                )}
              </DetailRow>
            )}

            {event.description && (
              <>
                <Separator />
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">Description</p>
                  <p className="whitespace-pre-wrap text-sm text-foreground/90">
                    {event.description}
                  </p>
                </div>
              </>
            )}

            {!!event.attendees?.length && (
              <>
                <Separator />
                <div>
                  <p className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    Attendees ({event.attendees.length})
                  </p>
                  <div className="space-y-2">
                    {event.attendees.map((a) => (
                      <div key={a.id} className="flex items-center gap-2.5">
                        <MemberAvatar member={{ name: a.name, avatarUrl: a.avatarUrl }} size="sm" />
                        <span className="text-sm">{a.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {linkHref && linkLabel && (
              <>
                <Separator />
                <Button variant="outline" className="w-full" asChild>
                  <Link href={linkHref}>
                    {linkLabel}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </Button>
              </>
            )}

            {synced && (
              <p className="rounded-xl border bg-secondary/40 p-3 text-xs text-muted-foreground">
                This entry is generated from the linked {syncedFrom?.toLowerCase()} and stays in
                step with it. Change the due date on the {syncedFrom?.toLowerCase()} to move it.
              </p>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete event?"
        description={`"${event.title}" will be removed from your calendar.`}
        confirmLabel="Delete event"
        onConfirm={() =>
          del.mutate(event.id, {
            onSuccess: () => {
              toast.success("Event deleted");
              onOpenChange(false);
            },
          })
        }
      />
    </>
  );
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof CalendarDays;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="text-sm font-medium">{children}</div>
      </div>
    </div>
  );
}
