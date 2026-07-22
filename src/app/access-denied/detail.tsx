"use client";

import { useSearchParams } from "next/navigation";

/**
 * Names the page they tried to open. Split into its own client component so
 * the surrounding page can stay static.
 */
export function AccessDeniedDetail() {
  const from = useSearchParams().get("from");
  if (!from) return null;

  return (
    <p className="mt-3 text-sm text-muted-foreground">
      <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-xs">
        {from}
      </span>{" "}
      is limited to admins and owners.
    </p>
  );
}
