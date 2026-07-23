"use client";

import { useRouter } from "next/navigation";
import { formatDistanceToNowStrict } from "date-fns";
import { Ban, Clock, LogOut, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { useSession } from "@/components/auth/session-provider";
import { useRole } from "@/hooks/use-role";
import type { LockReason } from "@/hooks/use-org-access";
import { dateLabel } from "@/lib/format";

const SUPPORT_EMAIL = "hello@kazimarketinggroup.co.uk";

/**
 * Shown instead of the app when a workspace is suspended or its plan has
 * ended. The database enforces the lock; this explains it and offers the way
 * out — which differs by role, since only an owner can actually renew.
 */
export function WorkspaceLocked({
  reason,
  endedAt,
}: {
  reason: LockReason;
  endedAt: string | null;
}) {
  const router = useRouter();
  const { signOut, organization } = useSession();
  const { isOwner } = useRole();

  const suspended = reason === "suspended" || reason === "cancelled";
  const orgName = organization?.name ?? "This workspace";

  const endedAgo = endedAt
    ? formatDistanceToNowStrict(new Date(endedAt), { addSuffix: true })
    : null;

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="pointer-events-none absolute inset-0 grid-fade opacity-60" />

      <header className="relative z-10 flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="font-display text-[17px] font-semibold tracking-tight">
            Jibraeel.ai
          </span>
        </div>
        <ThemeToggle />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-soft">
          <div
            className={
              suspended
                ? "mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/10"
                : "mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-warning/10"
            }
          >
            {suspended ? (
              <Ban className="h-6 w-6 text-danger" />
            ) : (
              <Clock className="h-6 w-6 text-warning" />
            )}
          </div>

          {suspended ? (
            <>
              <h1 className="text-center font-display text-2xl font-semibold tracking-tight">
                This workspace has been suspended
              </h1>
              <p className="mt-3 text-center text-sm leading-relaxed text-muted-foreground">
                Access to {orgName} is paused. Get in touch and we&apos;ll sort it out
                with you.
              </p>

              <Button className="mt-7 w-full" size="lg" asChild>
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    `Suspended workspace — ${orgName}`
                  )}`}
                >
                  <Mail className="h-4 w-4" /> Contact support
                </a>
              </Button>
            </>
          ) : isOwner ? (
            <>
              <h1 className="text-center font-display text-2xl font-semibold tracking-tight">
                {reason === "trial_ended" ? "Your trial has ended" : "Your plan has ended"}
              </h1>
              <p className="mt-3 text-center text-sm leading-relaxed text-muted-foreground">
                {endedAgo ? (
                  <>
                    {reason === "trial_ended" ? "Your trial" : "Your subscription"} ended{" "}
                    {endedAgo}
                    {endedAt && ` (${dateLabel(endedAt)})`}. Renew to get your team back
                    into {orgName} — your data is exactly where you left it.
                  </>
                ) : (
                  <>
                    Renew to get your team back into {orgName} — your data is exactly
                    where you left it.
                  </>
                )}
              </p>

              <Button className="mt-7 w-full" size="lg" asChild>
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    `Renew Jibraeel.ai — ${orgName}`
                  )}`}
                >
                  <Mail className="h-4 w-4" /> Renew your plan
                </a>
              </Button>
              <p className="mt-2.5 text-center text-xs text-muted-foreground">
                Self-serve billing is coming soon — for now we&apos;ll set this up with
                you directly.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-center font-display text-2xl font-semibold tracking-tight">
                This workspace&apos;s subscription has ended
              </h1>
              <p className="mt-3 text-center text-sm leading-relaxed text-muted-foreground">
                Please contact your workspace owner — only they can renew{" "}
                {orgName}. Nothing has been lost; access returns as soon as the plan
                is active again.
              </p>
            </>
          )}

          <Button variant="ghost" className="mt-4 w-full" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </main>
    </div>
  );
}
