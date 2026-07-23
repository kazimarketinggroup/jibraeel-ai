"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LogoDropzone } from "@/components/shared/logo-dropzone";
import Image from "next/image";
import favicon from "../../../public/favIcon.png";
import { ThemeToggle } from "@/components/theme-toggle";
import { toast } from "sonner";
import {
  useOrganization,
  useUpdateOrganization,
  useUploadLogo,
} from "@/hooks/use-organization";
import { useSession } from "@/components/auth/session-provider";
import { EASE, cn } from "@/lib/utils";

const STEPS = ["Welcome", "Business", "Logo", "Plan", "Done"];
const PLANS = [
  { id: "starter", name: "Starter", price: "$0", desc: "For individuals" },
  { id: "pro", name: "Pro", price: "$24", desc: "For growing teams", recommended: true },
  { id: "business", name: "Business", price: "$49", desc: "For scaling orgs" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: org } = useOrganization();
  const updateOrg = useUpdateOrganization();
  const uploadLogo = useUploadLogo();
  const { refresh: refreshSession } = useSession();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [plan, setPlan] = useState("pro");

  // Held locally and written once per step, rather than on every keystroke.
  const [form, setForm] = useState({
    name: "",
    industry: "Marketing & Advertising",
    size: "11–50",
  });
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // Seed the form from the organization created at signup. A social signup
  // has no company name, so the trigger generates "Someone's workspace" —
  // treat that as empty rather than pre-filling a placeholder.
  useEffect(() => {
    if (!org) return;
    const generated = /'s workspace$/.test(org.name ?? "");
    setForm((f) => ({
      name: f.name || (generated ? "" : org.name ?? ""),
      industry: org.industry || f.industry,
      size: org.size || f.size,
    }));
    setLogoUrl(org.logo_url ?? null);
  }, [org]);

  function go(next: number) {
    // Save the business details when leaving that step.
    if (step === 1 && next > step) {
      updateOrg.mutate({
        name: form.name.trim() || org?.name,
        industry: form.industry,
        size: form.size,
      });
    }
    setDir(next > step ? 1 : -1);
    setStep(next);
  }

  async function finish() {
    try {
      // Save the name too, in case they never left step 1.
      await updateOrg.mutateAsync({
        name: form.name.trim() || org?.name,
        industry: form.industry,
        size: form.size,
        onboarded: true,
      });

      // The session holds a cached copy of the organization; refresh it before
      // navigating, or AppShell still sees onboarded=false and bounces us
      // straight back here.
      await refreshSession();
      router.replace("/dashboard");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not finish setting up your workspace"
      );
    }
  }

  const variants = {
    enter: (d: number) => ({ opacity: 0, x: d * 40 }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: d * -40 }),
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="pointer-events-none absolute inset-0 grid-fade opacity-60" />
      <header className="relative z-10 flex items-center justify-between px-6 py-5">
        <Image src={favicon} alt="Jibraeel.ai" priority className="h-8 w-8" />
        <ThemeToggle />
      </header>

      {/* progress dots */}
      <div className="relative z-10 mx-auto mt-2 flex items-center gap-2">
        {STEPS.map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-all duration-500",
              i === step ? "w-7 bg-foreground" : i < step ? "w-1.5 bg-foreground" : "w-1.5 bg-muted"
            )}
          />
        ))}
      </div>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-8">
        <div className="w-full max-w-md">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={step}
              custom={dir}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.4, ease: EASE }}
            >
              {step === 0 && (
                <div className="text-center">
                  <Image
                    src={favicon}
                    alt="Jibraeel.ai"
                    priority
                    className="mx-auto mb-6 h-16 w-16 object-contain"
                  />
                  <h1 className="text-3xl font-bold tracking-tight">Welcome to Jibraeel.ai</h1>
                  <p className="mx-auto mt-3 max-w-sm text-muted-foreground">
                    Let's set up your workspace in a few quick steps. This takes about a minute.
                  </p>
                  <Button size="lg" className="mt-8 w-full" onClick={() => go(1)}>
                    Get started <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {step === 1 && (
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">Tell us about your business</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    We'll use this to personalize your workspace.
                  </p>
                  <div className="mt-6 space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="cname">Company name</Label>
                      <Input
                        id="cname"
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Acme Inc."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Industry</Label>
                      <Select
                        value={form.industry}
                        onValueChange={(v) => setForm((f) => ({ ...f, industry: v }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[
                            "Marketing & Advertising",
                            "Software & SaaS",
                            "Consulting",
                            "E-commerce",
                            "Finance",
                            "Other",
                          ].map((i) => (
                            <SelectItem key={i} value={i}>
                              {i}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Team size</Label>
                      <Select
                        value={form.size}
                        onValueChange={(v) => setForm((f) => ({ ...f, size: v }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["Just me", "2–10", "11–50", "51–200", "200+"].map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <StepNav onBack={() => go(0)} onNext={() => go(2)} />
                </div>
              )}

              {step === 2 && (
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">Add your logo</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Optional — it'll appear on your branded invoices. You can add it later.
                  </p>
                  <div className="mt-6">
                    <LogoDropzone
                      value={logoUrl}
                      busy={uploadLogo.isPending}
                      onFile={(file) =>
                        uploadLogo.mutate(file, {
                          onSuccess: (url) => {
                            setLogoUrl(url);
                            toast.success("Logo uploaded");
                          },
                          onError: (err) =>
                            toast.error(
                              err instanceof Error ? err.message : "Could not upload the logo"
                            ),
                        })
                      }
                      onClear={() => {
                        setLogoUrl(null);
                        updateOrg.mutate({ logoUrl: null });
                      }}
                    />
                  </div>
                  <StepNav onBack={() => go(1)} onNext={() => go(3)} nextLabel="Continue" skip={() => go(3)} />
                </div>
              )}

              {step === 3 && (
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">Choose your plan</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Start free for 14 days. Change anytime.
                  </p>
                  <div className="mt-6 space-y-3">
                    {PLANS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setPlan(p.id)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all",
                          plan === p.id
                            ? "border-foreground ring-1 ring-foreground/10"
                            : "hover:border-foreground/30"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "flex h-5 w-5 items-center justify-center rounded-full border",
                              plan === p.id && "border-foreground bg-foreground text-background"
                            )}
                          >
                            {plan === p.id && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{p.name}</span>
                              {p.recommended && (
                                <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium">
                                  Popular
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground">{p.desc}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold tabular-nums">{p.price}</span>
                          <span className="text-xs text-muted-foreground">/seat/mo</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <StepNav onBack={() => go(2)} onNext={() => go(4)} nextLabel="Finish setup" />
                </div>
              )}

              {step === 4 && (
                <div className="text-center">
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success/10"
                  >
                    <motion.svg
                      viewBox="0 0 48 48"
                      className="h-10 w-10 text-success"
                      fill="none"
                    >
                      <motion.path
                        d="M14 24l7 7 14-14"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.6, ease: EASE, delay: 0.2 }}
                      />
                    </motion.svg>
                  </motion.div>
                  <h1 className="text-3xl font-bold tracking-tight">You're all set</h1>
                  <p className="mx-auto mt-3 max-w-sm text-muted-foreground">
                    {form.name || org?.name || "Your workspace"} is ready to go. Let&apos;s open
                    your dashboard.
                  </p>
                  <Button
                    size="lg"
                    className="mt-8 w-full"
                    disabled={updateOrg.isPending}
                    onClick={finish}
                  >
                    Go to dashboard <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function StepNav({
  onBack,
  onNext,
  nextLabel = "Continue",
  skip,
}: {
  onBack: () => void;
  onNext: () => void;
  nextLabel?: string;
  skip?: () => void;
}) {
  return (
    <div className="mt-8 flex items-center justify-between">
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>
      <div className="flex items-center gap-2">
        {skip && (
          <Button variant="ghost" onClick={skip} className="text-muted-foreground">
            Skip
          </Button>
        )}
        <Button onClick={onNext}>
          {nextLabel} <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
