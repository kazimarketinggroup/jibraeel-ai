"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Click-to-edit text, Slack/Notion style.
 * Enter (or blur) saves, Escape cancels.
 */
export function InlineText({
  value,
  onSave,
  disabled,
  className,
  inputClassName,
  placeholder = "Untitled",
  multiline = false,
  title,
}: {
  value: string;
  onSave: (next: string) => void;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  multiline?: boolean;
  title?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  function commit() {
    const next = draft.trim();
    setEditing(false);
    if (!next || next === value) {
      setDraft(value);
      return;
    }
    onSave(next);
  }

  function cancel() {
    setDraft(value);
    setEditing(false);
  }

  if (!editing) {
    return (
      <button
        type="button"
        disabled={disabled}
        title={disabled ? title : "Click to edit"}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setEditing(true);
        }}
        className={cn(
          "-mx-1.5 -my-0.5 w-full rounded-md px-1.5 py-0.5 text-left transition-colors",
          disabled
            ? "cursor-default"
            : "cursor-text hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className
        )}
      >
        {value || <span className="text-muted-foreground">{placeholder}</span>}
      </button>
    );
  }

  const shared = {
    ref: inputRef as never,
    value: draft,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft(e.target.value),
    onBlur: commit,
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
    placeholder,
    className: cn(
      "-mx-1.5 -my-0.5 w-full rounded-md border border-ring bg-background px-1.5 py-0.5 outline-none",
      inputClassName
    ),
  };

  if (multiline) {
    return (
      <textarea
        {...shared}
        rows={2}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") cancel();
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) commit();
        }}
      />
    );
  }

  return (
    <input
      {...shared}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") commit();
        if (e.key === "Escape") cancel();
      }}
    />
  );
}
