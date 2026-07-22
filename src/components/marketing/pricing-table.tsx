"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Plan {
  name: string;
  monthly: number;
  yearly: number;
  tagline: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
}

const plans: Plan[] = [
  {
    name: "Starter",
    monthly: 0,
    yearly: 0,
    tagline: "For individuals getting organized.",
    features: ["1 workspace", "Up to 3 seats", "Pipeline & tasks", "Basic invoicing", "Community support"],
    cta: "Start free",
  },
  {
    name: "Pro",
    monthly: 29,
    yearly: 24,
    tagline: "For growing sales teams.",
    features: [
      "Everything in Starter",
      "Unlimited deals & tasks",
      "Branded invoicing",
      "Projects & comments",
      "Role-based access",
      "Priority support",
    ],
    cta: "Start free trial",
    highlighted: true,
  },
  {
    name: "Business",
    monthly: 59,
    yearly: 49,
    tagline: "For scaling organizations.",
    features: [
      "Everything in Pro",
      "Unlimited seats",
      "Advanced analytics",
      "SSO & audit logs",
      "API access",
      "White-glove migration",
    ],
    cta: "Contact sales",
  },
];

export function PricingTable() {
  const [yearly, setYearly] = useState(true);

  return (
    <div>
      <div className="mb-10 flex items-center justify-center gap-3">
        <span className={cn("text-sm", !yearly && "font-medium")}>Monthly</span>
        <button
          role="switch"
          aria-checked={yearly}
          onClick={() => setYearly((y) => !y)}
          className={cn(
            "relative h-6 w-11 rounded-full transition-colors",
            yearly ? "bg-foreground" : "bg-input"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-5 w-5 rounded-full bg-background shadow transition-transform",
              yearly ? "translate-x-[22px]" : "translate-x-0.5"
            )}
          />
        </button>
        <span className={cn("text-sm", yearly && "font-medium")}>
          Yearly <span className="text-success">· save 20%</span>
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => {
          const price = yearly ? plan.yearly : plan.monthly;
          return (
            <div
              key={plan.name}
              className={cn(
                "relative flex flex-col rounded-2xl border bg-card p-7 shadow-soft",
                plan.highlighted && "border-foreground/30 ring-1 ring-foreground/10"
              )}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background">
                  Recommended
                </span>
              )}
              <h3 className="text-lg font-semibold">{plan.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>
              <div className="mt-5 flex items-end gap-1">
                <span className="text-4xl font-bold tracking-tight tabular-nums">${price}</span>
                <span className="mb-1 text-sm text-muted-foreground">/seat/mo</span>
              </div>

              <Button
                className="mt-6"
                variant={plan.highlighted ? "default" : "outline"}
                asChild
              >
                <Link href="/signup">{plan.cta}</Link>
              </Button>

              <ul className="mt-7 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
                    <span className="text-foreground/90">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
