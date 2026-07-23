"use client";

import { motion } from "framer-motion";
import { Reveal } from "./reveal";
import { EASE, cn } from "@/lib/utils";

const stageData = [
  { label: "Lead", count: 8, color: "bg-foreground/25" },
  { label: "Qualified", count: 6, color: "bg-foreground/45" },
  { label: "Proposal", count: 5, color: "bg-foreground/65" },
  { label: "Negotiation", count: 3, color: "bg-foreground/85" },
  { label: "Won", count: 12, color: "bg-success" },
];

const revenue = [42, 55, 48, 63, 71, 68, 82, 91];

export function DashboardShowcase() {
  const total = stageData.reduce((s, d) => s + d.count, 0);
  const max = Math.max(...revenue);

  return (
    <section className="py-24 sm:py-28">
      <div className="container">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Your numbers, at a glance
          </p>
          <h2 className="font-display text-balance text-[40px] font-normal leading-[1.1] tracking-[-0.02em] sm:text-[50px]">
            Clarity the moment you log in
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Real-time pipeline health, revenue trends, and team activity — no spreadsheets,
            no guesswork.
          </p>
        </Reveal>

        <Reveal>
          <div className="grid gap-5 lg:grid-cols-3">
            {/* revenue trend — spans 2 */}
            <div className="rounded-2xl border bg-card p-6 shadow-soft lg:col-span-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Monthly recurring revenue</p>
                  <p className="mt-1 font-display text-3xl font-semibold tabular-nums">$338,200</p>
                </div>
                <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
                  +18.4% YoY
                </span>
              </div>
              <div className="mt-8 flex h-40 items-end gap-2.5">
                {revenue.map((v, i) => (
                  <motion.div
                    key={i}
                    className="flex-1 rounded-t-md bg-foreground/85"
                    initial={{ height: 0 }}
                    whileInView={{ height: `${(v / max) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, ease: EASE, delay: i * 0.06 }}
                  />
                ))}
              </div>
              <div className="mt-3 flex justify-between text-[11px] text-muted-foreground">
                {["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"].map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
            </div>

            {/* pipeline distribution */}
            <div className="rounded-2xl border bg-card p-6 shadow-soft">
              <p className="text-sm text-muted-foreground">Pipeline by stage</p>
              <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{total} deals</p>
              <div className="mt-6 space-y-3.5">
                {stageData.map((s, i) => (
                  <div key={s.label}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{s.label}</span>
                      <span className="font-medium tabular-nums">{s.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className={cn("h-full rounded-full", s.color)}
                        initial={{ width: 0 }}
                        whileInView={{ width: `${(s.count / total) * 100 * 2.2}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, ease: EASE, delay: i * 0.07 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* small stat tiles */}
            {[
              { l: "Avg. deal size", v: "$28.4K", d: "+4.1%" },
              { l: "Win rate", v: "68%", d: "+6.2%" },
              { l: "Invoices paid", v: "$182K", d: "on time" },
              { l: "Tasks shipped", v: "1,240", d: "this month" },
            ].map((t, i) => (
              <motion.div
                key={t.l}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, ease: EASE, delay: i * 0.05 }}
                className="rounded-2xl border bg-card p-5 shadow-soft"
              >
                <p className="text-sm text-muted-foreground">{t.l}</p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-2xl font-semibold tabular-nums">{t.v}</span>
                  <span className="text-xs font-medium text-success">{t.d}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
