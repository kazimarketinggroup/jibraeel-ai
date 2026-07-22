"use client";

import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Click-to-set due date with a calendar popover, plus quick presets.
 */
export function DatePicker({
  value,
  onChange,
  disabled,
  title,
  done,
}: {
  value?: string;
  onChange: (iso: string | undefined) => void;
  disabled?: boolean;
  title?: string;
  done?: boolean;
}) {
  const selected = value ? new Date(value) : undefined;
  const [month, setMonth] = useState(selected ?? new Date());
  const [open, setOpen] = useState(false);

  const overdue = isOverdue(value) && !done;

  const label = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-sm transition-colors",
        overdue ? "font-medium text-danger" : "text-muted-foreground",
        !disabled && "cursor-pointer hover:bg-accent/60"
      )}
    >
      <CalendarDays className="h-3.5 w-3.5" />
      {value ? format(new Date(value), "MMM d, yyyy") : "Set date"}
    </span>
  );

  if (disabled) {
    return (
      <span title={title} className="opacity-70">
        {label}
      </span>
    );
  }

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month)),
    end: endOfWeek(endOfMonth(month)),
  });

  function pick(d: Date) {
    onChange(d.toISOString());
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" onClick={(e) => e.stopPropagation()} title="Click to set due date">
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[292px] p-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* quick presets */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Preset label="Today" onClick={() => pick(new Date())} />
          <Preset
            label="Tomorrow"
            onClick={() => {
              const d = new Date();
              d.setDate(d.getDate() + 1);
              pick(d);
            }}
          />
          <Preset
            label="Next week"
            onClick={() => {
              const d = new Date();
              d.setDate(d.getDate() + 7);
              pick(d);
            }}
          />
        </div>

        {/* month nav */}
        <div className="mb-2 flex items-center justify-between">
          <button
            onClick={() => setMonth(subMonths(month, 1))}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-medium">{format(month, "MMMM yyyy")}</span>
          <button
            onClick={() => setMonth(addMonths(month, 1))}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* weekday header */}
        <div className="mb-1 grid grid-cols-7 gap-0.5">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <div
              key={i}
              className="flex h-7 items-center justify-center text-[11px] font-medium text-muted-foreground"
            >
              {d}
            </div>
          ))}
        </div>

        {/* days */}
        <div className="grid grid-cols-7 gap-0.5">
          {days.map((d) => {
            const isSelected = selected && isSameDay(d, selected);
            const inMonth = isSameMonth(d, month);
            return (
              <button
                key={d.toISOString()}
                onClick={() => pick(d)}
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg text-sm tabular-nums transition-colors",
                  !inMonth && "text-muted-foreground/40",
                  inMonth && !isSelected && "hover:bg-accent",
                  isToday(d) && !isSelected && "font-semibold text-foreground ring-1 ring-border",
                  isSelected && "bg-foreground font-semibold text-background"
                )}
              >
                {format(d, "d")}
              </button>
            );
          })}
        </div>

        {value && (
          <div className="mt-3 border-t pt-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground"
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
            >
              <X className="h-3.5 w-3.5" /> Clear due date
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Preset({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-full border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-accent"
    >
      {label}
    </button>
  );
}
