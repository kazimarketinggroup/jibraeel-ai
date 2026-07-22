"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CalendarEvent } from "@/lib/types";
import {
  createEvent,
  deleteEvent,
  getEvents,
  updateEvent,
  type CreateEventInput,
} from "@/services/events";

const KEY = ["events"];

export function useEvents() {
  return useQuery({ queryKey: KEY, queryFn: getEvents });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEventInput) => createEvent(input),
    // Show the new event on the grid straight away.
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<CalendarEvent[]>(KEY);
      const optimistic: CalendarEvent = { ...input, id: `tmp_${Date.now()}` };
      qc.setQueryData<CalendarEvent[]>(KEY, (old) => [...(old ?? []), optimistic]);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<CalendarEvent> }) =>
      updateEvent(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<CalendarEvent[]>(KEY);
      qc.setQueryData<CalendarEvent[]>(KEY, (old) =>
        old?.map((e) => (e.id === id ? { ...e, ...patch } : e))
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<CalendarEvent[]>(KEY);
      qc.setQueryData<CalendarEvent[]>(KEY, (old) => old?.filter((e) => e.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

/** Next N events from now, for the dashboard widget. */
export function useUpcomingEvents(count = 5) {
  const query = useEvents();
  const now = Date.now();
  const upcoming = (query.data ?? [])
    .filter((e) => new Date(e.endTime ?? e.startTime).getTime() >= now)
    .slice(0, count);
  return { ...query, data: upcoming };
}
