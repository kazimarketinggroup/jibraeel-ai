"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CountUp } from "./count-up";
import { EASE, cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: number;
  format?: (n: number) => string;
  trend?: number; // percentage, positive or negative
  sparkline?: number[];
  index?: number;
}

export function KpiCard({ label, value, format, trend, sparkline, index = 0 }: KpiCardProps) {
  const up = (trend ?? 0) >= 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE, delay: index * 0.06 }}
    >
      <Card className="relative overflow-hidden p-5">
        <div className="flex items-start justify-between">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          {trend !== undefined && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium",
                up ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
              )}
            >
              {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              {Math.abs(trend)}%
            </span>
          )}
        </div>
        <div className="mt-3 text-3xl font-bold tracking-tight tabular-nums">
          <CountUp value={value} format={format} />
        </div>
        {sparkline && sparkline.length > 1 && <Sparkline data={sparkline} className="mt-4" />}
      </Card>
    </motion.div>
  );
}

function Sparkline({ data, className }: { data: number[]; className?: string }) {
  const w = 120;
  const h = 32;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data
    .map((d, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((d - min) / range) * h;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={className}>
      <polyline
        points={pts}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-foreground/70"
      />
    </svg>
  );
}
