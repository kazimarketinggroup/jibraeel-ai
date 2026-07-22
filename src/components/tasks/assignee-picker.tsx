"use client";

import { useState } from "react";
import { Check, Plus, Search, UserPlus, X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { useTeam } from "@/hooks/use-team";
import { memberName } from "@/lib/lookups";
import { cn } from "@/lib/utils";

/** Short display name: "Jordan L." */
function shortName(name: string) {
  const [first, last] = name.split(" ");
  return last ? `${first} ${last.charAt(0)}.` : first;
}

/**
 * Inline multi-assignee picker. Click the avatars to add or remove people —
 * a task can have one or many assignees.
 */
export function AssigneePicker({
  value,
  onChange,
  disabled,
  title,
  /** Restrict the candidate list, e.g. to a project's members. */
  candidateIds,
  /** Tasks need at least one assignee; event attendees may be empty. */
  allowEmpty = false,
  placeholder = "Add people",
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  title?: string;
  candidateIds?: string[];
  allowEmpty?: boolean;
  placeholder?: string;
}) {
  const { data: team } = useTeam();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const pool = (team ?? []).filter(
    (m) => m.status === "active" && (!candidateIds || candidateIds.includes(m.id))
  );
  const candidates = pool.filter((m) =>
    m.name.toLowerCase().includes(query.toLowerCase())
  );

  function toggle(id: string) {
    if (value.includes(id)) {
      // Never leave a task with nobody on it (events may have no attendees).
      if (value.length === 1 && !allowEmpty) return;
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  }

  const pills = (
    <div className="flex flex-wrap items-center gap-1.5">
      {value.map((id) => (
        <span
          key={id}
          className="inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5"
        >
          <MemberAvatar member={{ name: memberName(id) }} size="sm" />
          <span className="text-xs font-medium">{shortName(memberName(id))}</span>
        </span>
      ))}
      {value.length === 0 && (
        <span className="text-sm text-muted-foreground">{placeholder}</span>
      )}
      {!disabled && (
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed text-muted-foreground transition-colors hover:border-foreground hover:text-foreground">
          <Plus className="h-3 w-3" />
        </span>
      )}
    </div>
  );

  if (disabled) {
    return (
      <span title={title} className="opacity-70">
        {pills}
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQuery(""); }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          title="Click to change who's assigned"
          className="rounded-md text-left transition-colors hover:opacity-80"
        >
          {pills}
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
            placeholder="Search people…"
            className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <p className="px-1 pb-1 text-xs text-muted-foreground">
          {value.length} selected · click to toggle
        </p>

        <div className="max-h-56 space-y-0.5 overflow-y-auto">
          {candidates.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No one found.</p>
          )}
          {candidates.map((m) => {
            const selected = value.includes(m.id);
            const isLastOne = selected && value.length === 1 && !allowEmpty;
            return (
              <button
                key={m.id}
                onClick={() => toggle(m.id)}
                disabled={isLastOne}
                title={isLastOne ? "A task needs at least one assignee" : undefined}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors",
                  selected ? "bg-accent/60" : "hover:bg-accent",
                  isLastOne && "cursor-not-allowed opacity-60"
                )}
              >
                <MemberAvatar member={{ name: m.name }} size="sm" />
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate">{m.name}</span>
                  {m.title && (
                    <span className="block truncate text-xs text-muted-foreground">{m.title}</span>
                  )}
                </span>
                {selected && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
