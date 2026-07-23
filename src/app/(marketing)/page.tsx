"use client";

import Link from "next/link";
import { ArrowRight, FileText, KanbanSquare, ListChecks } from "lucide-react";
import { Hero } from "@/components/marketing/hero";
import { FeatureSection } from "@/components/marketing/feature-section";
import {
  InvoiceVisual,
  PipelineVisual,
  TasksVisual,
} from "@/components/marketing/feature-visuals";
import { DashboardShowcase } from "@/components/marketing/dashboard-showcase";
import { PricingTable } from "@/components/marketing/pricing-table";
import { FAQAccordion } from "@/components/marketing/faq-accordion";
import { Reveal } from "@/components/marketing/reveal";
import { Button } from "@/components/ui/button";

const logos = ["Northwind", "Contoso", "Globex", "Umbrella", "Stark", "Wayne"];

const stats = [
  { value: "40K+", label: "Teams onboarded" },
  { value: "$2.1B", label: "Pipeline managed" },
  { value: "99.98%", label: "Uptime" },
  { value: "4.9/5", label: "Average rating" },
];

export default function LandingPage() {
  return (
    <>
      <Hero />

      {/* social proof */}
      <section className="border-y py-16">
        <div className="container">
          <p className="text-center text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Trusted by fast-moving teams across the Kazi Marketing Group network
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
            {logos.map((l) => (
              <span key={l} className="font-display text-lg font-semibold tracking-tight text-foreground/40 transition-colors hover:text-foreground/70">
                {l}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* features */}
      <section id="features" className="scroll-mt-24 py-24 sm:py-32">
        <div className="container">
          <Reveal className="mx-auto mb-20 max-w-2xl text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              One workspace
            </p>
            <h2 className="font-display text-balance text-[40px] font-normal leading-[1.1] tracking-[-0.02em] sm:text-[50px] lg:whitespace-nowrap lg:text-[44px]">
              Everything your business runs on.
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Stop stitching tools together. Jibraeel.ai unifies the whole journey — from first
              touch to final payment.
            </p>
          </Reveal>

          <div className="space-y-28">
            <FeatureSection
              eyebrow="Pipeline"
              icon={KanbanSquare}
              title="A pipeline that actually moves"
              description="Drag deals through every stage with buttery, optimistic updates. See value, owner, and days-in-stage at a glance."
              points={[
                "Six-stage kanban with spring-smooth drag & drop",
                "Instant list and board views",
                "Owner avatars and stage aging built in",
              ]}
              visual={<PipelineVisual />}
            />
            <FeatureSection
              eyebrow="Invoicing"
              icon={FileText}
              title="Branded invoices, sent in seconds"
              description="Build line-item invoices with live totals and your own logo, then track what's paid, pending, and overdue."
              points={[
                "Live subtotal, tax, and total calculation",
                "Print-ready branded preview",
                "Paid / pending / overdue tracking",
              ]}
              visual={<InvoiceVisual />}
              reverse
            />
            <FeatureSection
              eyebrow="Tasks & Projects"
              icon={ListChecks}
              title="Ship the work that closes the deal"
              description="Assign tasks, group by status, and keep projects moving with progress bars, comments, and role-aware access."
              points={[
                "Grouped task lists with priority and due dates",
                "Project progress and member roles",
                "Threaded comments on everything",
              ]}
              visual={<TasksVisual />}
            />
          </div>
        </div>
      </section>

      {/* dashboard showcase with relevant data */}
      <section className="border-t bg-secondary/30">
        <DashboardShowcase />
      </section>

      {/* stats band */}
      <section className="bg-foreground py-16 text-background">
        <div className="container grid grid-cols-2 gap-8 md:grid-cols-4">
          {stats.map((s) => (
            <Reveal key={s.label} className="text-center">
              <div className="font-display text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
                {s.value}
              </div>
              <div className="mt-1.5 text-sm text-background/60">{s.label}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* pricing */}
      <section id="pricing" className="scroll-mt-24 py-24 sm:py-32">
        <div className="container">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="font-display text-balance text-[40px] font-normal leading-[1.1] tracking-[-0.02em] sm:text-[50px]">
              Simple pricing. No surprises.
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Start free. Upgrade when you're ready. Cancel anytime.
            </p>
          </Reveal>
          <PricingTable />
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 py-24 sm:py-32">
        <div className="container">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="font-display text-balance text-[40px] font-normal leading-[1.1] tracking-[-0.02em] sm:text-[50px]">
              Questions, answered
            </h2>
          </Reveal>
          <FAQAccordion />
        </div>
      </section>

      {/* final CTA */}
      <section className="py-24 sm:py-32">
        <div className="container">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border bg-foreground px-8 py-20 text-center text-background">
              <div className="relative mx-auto max-w-2xl">
                <h2 className="font-display text-balance text-[40px] font-normal leading-[1.1] tracking-[-0.02em] sm:text-[50px]">
                  Your best quarter starts today.
                </h2>
                <p className="mx-auto mt-4 max-w-md text-lg text-background/70">
                  Join thousands of teams closing more, faster, with Jibraeel.ai by KMG.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Button size="lg" variant="secondary" asChild>
                    <Link href="/signup">
                      Start free <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-background/20 bg-transparent text-background hover:bg-background/10 hover:text-background"
                    asChild
                  >
                    <Link href="/login">Sign in</Link>
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
