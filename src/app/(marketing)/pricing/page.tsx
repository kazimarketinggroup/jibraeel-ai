import { PricingTable } from "@/components/marketing/pricing-table";
import { FAQAccordion } from "@/components/marketing/faq-accordion";
import { Reveal } from "@/components/marketing/reveal";

export const metadata = { title: "Pricing — Jibraeel.ai" };

export default function PricingPage() {
  return (
    <>
      <section className="pt-36 pb-16 sm:pt-44">
        <div className="container">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h1 className="font-display text-5xl font-semibold tracking-tight sm:text-6xl">
              Pricing that scales with you
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              One flat price per seat. Every feature included. Start free for 14 days.
            </p>
          </Reveal>
          <PricingTable />
        </div>
      </section>

      <section className="py-24">
        <div className="container">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Common questions</h2>
          </Reveal>
          <FAQAccordion />
        </div>
      </section>
    </>
  );
}
