"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductMockup } from "./product-mockup";
import { EASE } from "@/lib/utils";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-36 pb-24 sm:pt-44">
      <div className="pointer-events-none absolute inset-0 grid-fade" />
      {/* soft brand wash */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-brand/5 blur-[120px]" />

      <div className="container relative">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border bg-card/70 py-1.5 px-3.5 text-xs font-medium text-muted-foreground backdrop-blur"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            A Kazi Marketing Group Product
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.05 }}
            className="font-display text-balance text-5xl font-semibold tracking-[-0.03em] sm:text-6xl md:text-[76px] md:leading-[1.02]"
          >
            Introducing Jibraeel<span className="text-brand">.ai</span>.
            <br />
            <span className="text-muted-foreground">The workspace that runs itself.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.12 }}
            className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground"
          >
            Pipeline, invoicing, tasks, and your whole team in one calm workspace.
            Built by Kazi Marketing Group for teams that move fast.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.18 }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Button size="lg" asChild>
              <Link href="/signup">
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/pricing">See pricing</Link>
            </Button>
          </motion.div>
          <p className="mt-4 text-xs text-muted-foreground">
            Free 14-day trial · No credit card required · Cancel anytime
          </p>
        </div>

        <div className="mt-24">
          <ProductMockup />
        </div>
      </div>
    </section>
  );
}
