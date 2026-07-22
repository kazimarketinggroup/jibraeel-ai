"use client";

import { useState } from "react";
import { Building2, Check, Search, X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useClients } from "@/hooks/use-clients";
import { cn } from "@/lib/utils";

/** Inline picker for "which client is this work for?". */
export function ClientPicker({
  value,
  onChange,
  disabled,
  title,
}: {
  value?: string;
  onChange: (clientId: string | undefined) => void;
  disabled?: boolean;
  title?: string;
}) {
  const { data: clients } = useClients();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = clients?.find((c) => c.id === value);
  const candidates = (clients ?? []).filter(
    (c) =>
      c.status !== "archived" &&
      (c.companyName.toLowerCase().includes(query.toLowerCase()) ||
        c.name.toLowerCase().includes(query.toLowerCase()))
  );

  const label = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-sm transition-colors",
        selected ? "text-foreground" : "text-muted-foreground",
        !disabled && "cursor-pointer hover:bg-accent/60"
      )}
    >
      <Building2 className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{selected ? selected.companyName : "No client"}</span>
    </span>
  );

  if (disabled) {
    return (
      <span title={title} className="opacity-70">
        {label}
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQuery(""); }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          title="Click to set the client"
        >
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 p-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients…"
            className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="max-h-56 space-y-0.5 overflow-y-auto">
          {candidates.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No clients found.</p>
          )}
          {candidates.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                onChange(c.id);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors",
                c.id === value ? "bg-accent/60" : "hover:bg-accent"
              )}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary text-[10px] font-semibold">
                {c.companyName.slice(0, 2).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate">{c.companyName}</span>
                <span className="block truncate text-xs text-muted-foreground">{c.name}</span>
              </span>
              {c.id === value && <Check className="h-4 w-4 shrink-0" />}
            </button>
          ))}
        </div>

        {value && (
          <div className="mt-1 border-t pt-1">
            <button
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent"
            >
              <X className="h-3.5 w-3.5" /> Clear client
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
