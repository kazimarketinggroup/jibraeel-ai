"use client";

import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Logo picker. Hands the raw File to the caller, which uploads it to storage
 * — `value` is the resulting public URL.
 */
export function LogoDropzone({
  value,
  onFile,
  onClear,
  busy,
  className,
}: {
  value: string | null;
  onFile: (file: File) => void;
  onClear: () => void;
  busy?: boolean;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const accept = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("Please choose an image file");
        return;
      }
      if (file.size > 4 * 1024 * 1024) {
        toast.error("Image must be under 4MB");
        return;
      }
      onFile(file);
    },
    [onFile]
  );

  return (
    <div className={className}>
      {value ? (
        <div className="flex items-center gap-4 rounded-2xl border bg-card p-4">
          <img
            src={value}
            alt="Company logo"
            className="h-16 w-16 rounded-xl border object-contain p-1"
          />
          <div className="flex-1">
            <p className="text-sm font-medium">Logo uploaded</p>
            <p className="text-xs text-muted-foreground">This appears on your invoices.</p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label="Remove logo">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) accept(file);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-10 text-center transition-colors",
            dragging ? "border-foreground bg-accent/50" : "border-border hover:bg-accent/30",
            busy && "opacity-60"
          )}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary">
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : dragging ? (
              <UploadCloud className="h-5 w-5" />
            ) : (
              <ImagePlus className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="text-sm font-medium">
              {busy ? "Uploading…" : "Drop your logo here, or click to browse"}
            </p>
            <p className="text-xs text-muted-foreground">PNG, JPG or SVG · up to 4MB</p>
          </div>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) accept(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
