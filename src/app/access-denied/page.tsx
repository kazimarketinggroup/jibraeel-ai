import Link from "next/link";
import { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand";
import { AccessDeniedDetail } from "./detail";

export const metadata = { title: "Access denied — Jibraeel.ai" };

/**
 * Where middleware sends someone who opened a route their role can't reach.
 * Deliberately a real page rather than a silent redirect or blank screen —
 * it explains what happened and offers a way back.
 */
export default function AccessDeniedPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="pointer-events-none absolute inset-0 grid-fade opacity-60" />

      <header className="relative z-10 flex items-center gap-2.5 px-6 py-5">
        <Logo />
        <span className="font-display text-[17px] font-semibold tracking-tight">
          Jibraeel.ai
        </span>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-soft">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary">
            <ShieldAlert className="h-6 w-6 text-muted-foreground" />
          </div>

          <h1 className="font-display text-2xl font-semibold tracking-tight">
            You don&apos;t have access to this page
          </h1>

          <Suspense fallback={null}>
            <AccessDeniedDetail />
          </Suspense>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            If you think you should have access, ask an admin in your workspace to
            change your role.
          </p>

          <Button className="mt-7 w-full" size="lg" asChild>
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
