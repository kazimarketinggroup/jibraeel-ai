"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useState } from "react";
import { EASE, cn } from "@/lib/utils";

const faqs = [
  {
    q: "Is Jibraeel.ai really free to start?",
    a: "Yes. Every plan starts with a 14-day free trial, and no credit card is required. You can invite your team and explore every feature before you decide.",
  },
  {
    q: "Can I manage roles and permissions?",
    a: "Absolutely. Jibraeel.ai ships with Owner, Admin, and Employee roles out of the box. Owners and admins run the sales pipeline and billing, while employees get a focused view of their own tasks, projects, and calendar.",
  },
  {
    q: "Does it handle invoicing and payments?",
    a: "You can build branded invoices with live totals, send them to clients, and track paid, pending, and overdue balances — all styled with your own company logo.",
  },
  {
    q: "How does the pipeline work?",
    a: "Drag deals across a six-stage kanban — Lead through Won and Lost — with instant, optimistic updates. Switch to a table view anytime for bulk work.",
  },
  {
    q: "Can I migrate my existing data?",
    a: "Yes. Import via CSV during onboarding, or use our API to sync from your current tools. Our team can help with white-glove migration on the Business plan.",
  },
];

export function FAQAccordion() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-2xl divide-y divide-border rounded-2xl border bg-card">
      {faqs.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={f.q} className="px-6">
            <button
              className="flex w-full items-center justify-between gap-4 py-5 text-left"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
            >
              <span className="text-base font-medium">{f.q}</span>
              <Plus
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300",
                  isOpen && "rotate-45"
                )}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="overflow-hidden"
                >
                  <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
