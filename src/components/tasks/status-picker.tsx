"use client";

import { useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { STATUS_COLORS, type StatusOption } from "@/lib/types";
import { resolveStatus, useAllStatuses, useStatusStore } from "@/store/status-store";
import { cn } from "@/lib/utils";

/**
 * Click-to-change status pill. Anyone who can edit the task can pick a
 * status, and can also define a new custom one inline.
 */
export function StatusPicker({
  value,
  onChange,
  disabled,
  title,
}: {
  value: string;
  onChange: (statusId: string) => void;
  disabled?: boolean;
  title?: string;
}) {
  const all = useAllStatuses();
  const addStatus = useStatusStore((s) => s.addStatus);
  const removeStatus = useStatusStore((s) => s.removeStatus);
  const current = resolveStatus(value, all);

  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [label, setLabel] = useState("");
  const [colorIdx, setColorIdx] = useState(0);

  function createStatus() {
    const name = label.trim();
    if (!name) return;
    const color = STATUS_COLORS[colorIdx];
    const created = addStatus({
      label: name,
      cls: color.cls,
      dot: color.dot,
    });
    onChange(created.id);
    setLabel("");
    setCreating(false);
    setOpen(false);
  }

  const pill = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-all",
        current.cls,
        !disabled && "cursor-pointer hover:ring-2 hover:ring-ring/30"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", current.dot)} />
      {current.label}
    </span>
  );

  if (disabled) {
    return (
      <span title={title} className="opacity-70">
        {pill}
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) setCreating(false); }}>
      <PopoverTrigger asChild>
        <button type="button" onClick={(e) => e.stopPropagation()} title="Click to change status">
          {pill}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 p-2"
        onClick={(e) => e.stopPropagation()}
      >
        {!creating ? (
          <>
            <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Set status</p>
            <div className="max-h-64 space-y-0.5 overflow-y-auto">
              {all.map((s) => (
                <StatusRow
                  key={s.id}
                  status={s}
                  selected={s.id === value}
                  onSelect={() => {
                    onChange(s.id);
                    setOpen(false);
                  }}
                  onDelete={
                    s.builtIn
                      ? undefined
                      : () => {
                          removeStatus(s.id);
                          if (s.id === value) onChange("todo");
                        }
                  }
                />
              ))}
            </div>
            <div className="mt-1 border-t pt-1">
              <button
                onClick={() => setCreating(true)}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-accent"
              >
                <Plus className="h-3.5 w-3.5" />
                Create custom status
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-3 p-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">New status</p>
              <button
                onClick={() => setCreating(false)}
                className="rounded p-0.5 text-muted-foreground hover:bg-accent"
                aria-label="Cancel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <Input
              autoFocus
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Blocked"
              onKeyDown={(e) => {
                if (e.key === "Enter") createStatus();
                if (e.key === "Escape") setCreating(false);
              }}
            />
            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">Color</p>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_COLORS.map((c, i) => (
                  <button
                    key={c.name}
                    onClick={() => setColorIdx(i)}
                    title={c.name}
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors",
                      i === colorIdx ? "border-foreground" : "border-transparent"
                    )}
                  >
                    <span className={cn("h-4 w-4 rounded-full", c.dot)} />
                  </button>
                ))}
              </div>
            </div>
            <Button size="sm" className="w-full" onClick={createStatus} disabled={!label.trim()}>
              Create & apply
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function StatusRow({
  status,
  selected,
  onSelect,
  onDelete,
}: {
  status: StatusOption;
  selected: boolean;
  onSelect: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="group flex items-center gap-1">
      <button
        onClick={onSelect}
        className="flex flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-accent"
      >
        <span className={cn("h-2 w-2 shrink-0 rounded-full", status.dot)} />
        <span className="flex-1 text-left">{status.label}</span>
        {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
      </button>
      {onDelete && (
        <button
          onClick={onDelete}
          aria-label={`Delete ${status.label}`}
          className="rounded p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-destructive group-hover:opacity-100"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
