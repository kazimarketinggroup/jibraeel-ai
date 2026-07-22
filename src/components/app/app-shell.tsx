"use client";

import { motion } from "framer-motion";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/components/auth/session-provider";
import { useOrgAccess } from "@/hooks/use-org-access";
import { WorkspaceLocked } from "./workspace-locked";
import { CircleAlert } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { useTeam } from "@/hooks/use-team";
import { useClients } from "@/hooks/use-clients";
import { EASE, cn } from "@/lib/utils";

/** Routes that benefit from the full viewport width (dense tables/boards). */
const WIDE_ROUTES = ["/tasks", "/deals"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { organization, loading } = useSession();
  const access = useOrgAccess();

  // Load these once here so every page can resolve member and client names
  // synchronously, without each component fetching them again.
  useTeam();
  useClients();

  // A workspace that hasn't been set up yet goes through onboarding first.
  // `organization` is null while it loads, so waiting for it avoids a
  // redirect based on a half-loaded session.
  useEffect(() => {
    if (loading || !organization) return;
    if (organization.onboarded === false) {
      router.replace("/onboarding");
    }
  }, [loading, organization, router]);

  // A suspended or lapsed workspace gets the lock screen instead of the app.
  // The database enforces this too — nothing here would load anyway — but
  // stopping at the shell means no sidebar, no queries, no flash of content.
  if (!access.loading && !access.allowed && access.reason) {
    return <WorkspaceLocked reason={access.reason} endedAt={access.endedAt} />;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        {/* A failed payment doesn't lock the workspace, but it shouldn't go
            unnoticed either. */}
        {access.pastDue && (
          <div className="flex items-center gap-2 border-b border-warning/30 bg-warning/5 px-4 py-2.5 text-sm sm:px-6">
            <CircleAlert className="h-4 w-4 shrink-0 text-warning" />
            <span>
              Your last payment didn&apos;t go through. Update your billing details to
              avoid losing access.
            </span>
          </div>
        )}

        <main className="flex-1">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: EASE }}
            className={cn(
              "mx-auto w-full px-4 py-6 sm:px-6 sm:py-8",
              // Data-dense pages get the full viewport width; the rest stay
              // in the comfortable reading container.
              WIDE_ROUTES.some((r) => pathname.startsWith(r))
                ? "max-w-none"
                : "max-w-[1280px]"
            )}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
