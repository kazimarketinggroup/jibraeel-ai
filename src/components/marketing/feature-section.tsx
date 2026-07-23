"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Reveal } from "./reveal";
import { EASE, cn } from "@/lib/utils";

interface FeatureSectionProps {
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
  icon: LucideIcon;
  visual: React.ReactNode;
  reverse?: boolean;
}

export function FeatureSection({
  eyebrow,
  title,
  description,
  points,
  icon: Icon,
  visual,
  reverse,
}: FeatureSectionProps) {
  return (
    <div
      className={cn(
        "grid items-center gap-10 lg:grid-cols-2 lg:gap-16",
        reverse && "lg:[&>*:first-child]:order-2"
      )}
    >
      <Reveal>
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          <Icon className="h-3.5 w-3.5" />
          {eyebrow}
        </div>
        <h3 className="font-display text-balance text-[34px] font-normal leading-[1.12] tracking-[-0.02em] sm:text-[42px] lg:whitespace-nowrap lg:text-[36px]">{title}</h3>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{description}</p>
        <ul className="mt-6 space-y-3">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3 text-sm">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                  <path d="M2.5 6.5L5 9l4.5-5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="text-foreground/90">{p}</span>
            </li>
          ))}
        </ul>
      </Reveal>

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        {visual}
      </motion.div>
    </div>
  );
}
