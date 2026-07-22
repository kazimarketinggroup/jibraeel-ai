"use client";

import { motion } from "framer-motion";
import { EASE, cn } from "@/lib/utils";

export interface DistSegment {
  label: string;
  value: number;
  /** tailwind bg class — grayscale steps + a single muted accent per stage */
  color: string;
}

export function DistributionBar({ segments }: { segments: DistSegment[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;

  return (
    <div className="space-y-4">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
        {segments.map((s, i) => (
          <motion.div
            key={s.label}
            className={cn("h-full", s.color)}
            initial={{ width: 0 }}
            animate={{ width: `${(s.value / total) * 100}%` }}
            transition={{ duration: 0.9, ease: EASE, delay: i * 0.05 }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-2">
            <span className={cn("h-2.5 w-2.5 rounded-sm", s.color)} />
            <span className="text-xs text-muted-foreground">{s.label}</span>
            <span className="text-xs font-medium tabular-nums">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
