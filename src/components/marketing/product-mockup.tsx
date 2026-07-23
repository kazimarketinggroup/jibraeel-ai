"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { ArrowUpRight, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A realistic Jibraeel.ai dashboard rendered inside a browser window frame.
 * Stands in for a product screenshot with soft shadow + scroll parallax.
 */
export function ProductMockup({ tilt = true }: { tilt?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const rotate = useTransform(scrollYProgress, [0, 0.5], [tilt ? 5 : 0, 0]);

  return (
    <motion.div ref={ref} style={{ y }} className="relative [perspective:1800px]">
      {/* floating stat chips */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -left-4 top-24 z-20 hidden rounded-2xl border bg-card/95 p-3.5 shadow-soft-lg backdrop-blur lg:block"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-success/10 text-success">
            <ArrowUpRight className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Won this month</p>
            <p className="text-lg font-bold tabular-nums">$182,400</p>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -right-4 bottom-16 z-20 hidden rounded-2xl border bg-card/95 p-3.5 shadow-soft-lg backdrop-blur lg:block"
      >
        <p className="text-[11px] text-muted-foreground">Win rate</p>
        <div className="flex items-end gap-2">
          <p className="text-lg font-bold tabular-nums">68%</p>
          <span className="mb-1 text-[11px] font-medium text-success">+6.2%</span>
        </div>
      </motion.div>

      <motion.div
        style={{ rotateX: rotate }}
        className="relative mx-auto max-w-5xl overflow-hidden rounded-2xl border border-black/10 bg-card shadow-soft-lg dark:border-white/10"
      >
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b bg-secondary/50 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-danger/50" />
          <span className="h-3 w-3 rounded-full bg-warning/50" />
          <span className="h-3 w-3 rounded-full bg-success/50" />
          <div className="mx-auto flex h-6 w-72 items-center justify-center gap-1.5 rounded-md bg-background/70 text-[10px] text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full border border-muted-foreground/40" />
            app.jibraeel.ai/dashboard
          </div>
        </div>

        <div className="flex">
          {/* mini sidebar */}
          <div className="hidden w-48 shrink-0 border-r p-3 sm:block">
            <div className="mb-5 flex items-center gap-2">
              <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden>
                <path d="M14 25V13" stroke="hsl(var(--brand))" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M14 14c0-5 3.2-8.4 8.5-8.9C22.9 10 19.6 14 14 14Z" fill="hsl(var(--brand))" />
                <path d="M14 17c-4.2 0-7-2.8-7.5-7C11 10.4 14 12.8 14 17Z" fill="hsl(var(--brand))" opacity="0.62" />
              </svg>
              <span className="text-xs font-semibold">Jibraeel<span className="text-brand">.ai</span></span>
            </div>
            {[
              { l: "Dashboard", active: true },
              { l: "Deals", badge: "12" },
              { l: "Invoices" },
              { l: "Tasks", badge: "7" },
              { l: "Projects" },
              { l: "Team" },
            ].map((it) => (
              <div
                key={it.l}
                className={cn(
                  "mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2",
                  it.active && "bg-secondary"
                )}
              >
                <span className={cn("h-3 w-3 rounded", it.active ? "bg-foreground" : "bg-muted-foreground/30")} />
                <span className={cn("text-[11px]", it.active ? "font-medium" : "text-muted-foreground")}>
                  {it.l}
                </span>
                {it.badge && (
                  <span className="ml-auto rounded-full bg-secondary px-1.5 text-[9px] font-semibold text-muted-foreground">
                    {it.badge}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* content */}
          <div className="flex-1 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Good morning, Alex</div>
                <div className="text-[11px] text-muted-foreground">Here's how your business is performing.</div>
              </div>
              <div className="flex h-7 items-center gap-1.5 rounded-full bg-foreground px-3 text-[11px] font-medium text-background">
                <span>+ New deal</span>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { l: "Pipeline value", v: "$412K", d: "+12%" },
                { l: "Deals won", v: "18", d: "+8%" },
                { l: "Active deals", v: "34", d: "−3%" },
                { l: "Due today", v: "5", d: "" },
              ].map((k) => (
                <div key={k.l} className="rounded-xl border p-3">
                  <div className="text-[9px] text-muted-foreground">{k.l}</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <div className="text-lg font-bold tabular-nums">{k.v}</div>
                    {k.d && (
                      <span
                        className={cn(
                          "text-[9px] font-medium",
                          k.d.startsWith("−") ? "text-danger" : "text-success"
                        )}
                      >
                        {k.d}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              {/* chart */}
              <div className="rounded-xl border p-4 lg:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
                    <TrendingUp className="h-3 w-3" /> Pipeline growth
                  </div>
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-[9px] font-medium text-success">
                    +12% this quarter
                  </span>
                </div>
                <MiniAreaChart />
                <div className="mt-2 flex justify-between text-[8px] text-muted-foreground">
                  {["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"].map((m) => (
                    <span key={m}>{m}</span>
                  ))}
                </div>
              </div>

              {/* activity */}
              <div className="rounded-xl border p-4">
                <div className="mb-3 text-[10px] font-medium text-muted-foreground">Recent activity</div>
                <div className="space-y-3">
                  {[
                    { n: "Sarah C.", a: "won Wayne Ent.", ok: true },
                    { n: "Jordan L.", a: "moved Cyberdyne" },
                    { n: "Stark Inc.", a: "paid INV-1042", ok: true },
                    { n: "Priya N.", a: "added a deal" },
                  ].map((r, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[8px] font-semibold",
                          r.ok ? "bg-success/10 text-success" : "bg-secondary text-muted-foreground"
                        )}
                      >
                        {r.n.charAt(0)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="text-[9px] font-medium">{r.n}</span>{" "}
                        <span className="text-[9px] text-muted-foreground">{r.a}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function MiniAreaChart() {
  return (
    <svg viewBox="0 0 320 80" className="h-20 w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="mockFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--foreground))" stopOpacity="0.22" />
          <stop offset="100%" stopColor="hsl(var(--foreground))" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 62 C40 54 60 38 100 42 C140 46 160 20 200 24 C240 28 270 10 320 6 L320 80 L0 80 Z"
        fill="url(#mockFill)"
      />
      <path
        d="M0 62 C40 54 60 38 100 42 C140 46 160 20 200 24 C240 28 270 10 320 6"
        fill="none"
        stroke="hsl(var(--foreground))"
        strokeWidth="2"
      />
      {[
        [100, 42],
        [200, 24],
        [320, 6],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.5" fill="hsl(var(--foreground))" />
      ))}
    </svg>
  );
}
