"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { format } from "date-fns";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AssigneePicker } from "@/components/tasks/assignee-picker";
import { useCreateEvent, useUpdateEvent } from "@/hooks/use-events";
import { memberById } from "@/lib/lookups";
import type { CalendarEvent } from "@/lib/types";

const schema = z
  .object({
    title: z.string().min(1, "Title is required"),
    // Only manually-creatable types — due dates come from their source record.
    type: z.enum(["meeting", "custom"]),
    date: z.string().min(1, "Pick a date"),
    allDay: z.boolean(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    description: z.string().optional(),
    location: z.string().optional(),
    attendeeIds: z.array(z.string()),
  })
  .superRefine((v, ctx) => {
    if (v.allDay) return;
    if (!v.startTime) {
      ctx.addIssue({ code: "custom", path: ["startTime"], message: "Start time is required" });
      return;
    }
    if (!v.endTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "End time is required" });
      return;
    }
    if (v.endTime <= v.startTime) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time must be after the start time",
      });
    }
  });

type FormValues = z.infer<typeof schema>;

/** Combine a yyyy-MM-dd date with an HH:mm time into an ISO string. */
function toISO(date: string, time?: string) {
  const d = new Date(`${date}T${time ?? "00:00"}:00`);
  return d.toISOString();
}

export function EventFormDialog({
  open,
  onOpenChange,
  event,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  event?: CalendarEvent;
  /** Pre-select a day when creating from a month-grid cell. */
  defaultDate?: Date;
}) {
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const editing = !!event;

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      type: "meeting",
      date: format(new Date(), "yyyy-MM-dd"),
      allDay: false,
      startTime: "09:00",
      endTime: "10:00",
      attendeeIds: [],
    },
  });

  const allDay = watch("allDay");

  useEffect(() => {
    if (!open) return;
    if (event) {
      const start = new Date(event.startTime);
      reset({
        title: event.title,
        type: event.type === "custom" ? "custom" : "meeting",
        date: format(start, "yyyy-MM-dd"),
        allDay: event.allDay,
        startTime: event.allDay ? "09:00" : format(start, "HH:mm"),
        endTime: event.endTime ? format(new Date(event.endTime), "HH:mm") : "10:00",
        description: event.description ?? "",
        location: event.location ?? "",
        attendeeIds: event.attendees?.map((a) => a.id) ?? [],
      });
    } else {
      reset({
        title: "",
        type: "meeting",
        date: format(defaultDate ?? new Date(), "yyyy-MM-dd"),
        allDay: false,
        startTime: "09:00",
        endTime: "10:00",
        description: "",
        location: "",
        attendeeIds: [],
      });
    }
  }, [open, event, defaultDate, reset]);

  function onSubmit(values: FormValues) {
    const attendees = values.attendeeIds
      .map((id) => memberById(id))
      .filter((m): m is NonNullable<typeof m> => !!m)
      .map((m) => ({ id: m.id, name: m.name, avatarUrl: m.avatarUrl }));

    const payload = {
      title: values.title,
      type: values.type,
      allDay: values.allDay,
      startTime: toISO(values.date, values.allDay ? undefined : values.startTime),
      endTime: values.allDay ? undefined : toISO(values.date, values.endTime),
      description: values.description || undefined,
      location: values.location || undefined,
      attendees: attendees.length ? attendees : undefined,
    };

    if (editing && event) {
      update.mutate(
        { id: event.id, patch: payload },
        {
          onSuccess: () => {
            toast.success("Event updated");
            onOpenChange(false);
          },
        }
      );
    } else {
      create.mutate(payload, {
        onSuccess: () => {
          toast.success("Event created");
          onOpenChange(false);
        },
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit event" : "New event"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Update the details of this event."
              : "Add a meeting or a custom entry to the calendar."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ev-title">Title</Label>
            <Input id="ev-title" {...register("title")} placeholder="Client call — Acme Corp" />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="meeting">Meeting</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="text-xs text-muted-foreground">
                Task and invoice due dates are generated automatically.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-date">Date</Label>
              <Input id="ev-date" type="date" {...register("date")} />
              {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border p-3.5">
            <div>
              <p className="text-sm font-medium">All day</p>
              <p className="text-xs text-muted-foreground">Hide the start and end times.</p>
            </div>
            <Controller
              control={control}
              name="allDay"
              render={({ field }) => (
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          {!allDay && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ev-start">Start time</Label>
                <Input id="ev-start" type="time" {...register("startTime")} />
                {errors.startTime && (
                  <p className="text-xs text-destructive">{errors.startTime.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-end">End time</Label>
                <Input id="ev-end" type="time" {...register("endTime")} />
                {errors.endTime && (
                  <p className="text-xs text-destructive">{errors.endTime.message}</p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="ev-loc">Location or meeting link</Label>
            <Input
              id="ev-loc"
              {...register("location")}
              placeholder="Boardroom A, or https://meet.google.com/…"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Attendees</Label>
            <Controller
              control={control}
              name="attendeeIds"
              render={({ field }) => (
                <div className="flex min-h-10 items-center rounded-xl border border-input px-3 py-2">
                  <AssigneePicker value={field.value} onChange={field.onChange} allowEmpty />
                </div>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ev-desc">Description</Label>
            <Textarea id="ev-desc" {...register("description")} placeholder="Agenda, notes…" />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {editing ? "Save changes" : "Create event"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
