"use client";

import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EASE } from "@/lib/utils";
import { formatCompact } from "@/lib/utils";

interface AreaPoint {
  [key: string]: string | number;
}

export function PipelineAreaChart({
  data,
  xKey,
  yKey,
  height = 260,
}: {
  data: AreaPoint[];
  xKey: string;
  yKey: string;
  height?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, ease: EASE }}
      style={{ height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--foreground))" stopOpacity={0.28} />
              <stop offset="100%" stopColor="hsl(var(--foreground))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="hsl(var(--border))"
            strokeOpacity={0.6}
          />
          <XAxis
            dataKey={xKey}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            dy={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            tickFormatter={(v) => formatCompact(Number(v))}
            width={48}
          />
          <Tooltip
            cursor={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="rounded-xl border bg-popover px-3 py-2 text-sm shadow-soft">
                  <p className="font-medium">{label}</p>
                  <p className="tabular-nums text-muted-foreground">
                    {formatCompact(Number(payload[0].value))}
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey={yKey}
            stroke="hsl(var(--foreground))"
            strokeWidth={2}
            fill="url(#areaFill)"
            animationDuration={1400}
            animationEasing="ease-out"
            dot={false}
            activeDot={{ r: 4, fill: "hsl(var(--foreground))", stroke: "hsl(var(--background))", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
