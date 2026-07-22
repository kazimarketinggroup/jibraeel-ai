"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const ALL_PROVIDERS = [
  { id: "google", label: "Google", icon: GoogleIcon },
  { id: "github", label: "GitHub", icon: GitHubIcon },
  { id: "apple", label: "Apple", icon: AppleIcon },
] as const;

type ProviderId = (typeof ALL_PROVIDERS)[number]["id"];

/**
 * Which providers are switched on in Supabase. Showing a button for a
 * provider that isn't configured just produces a confusing error, so keep
 * this in step with Authentication → Providers.
 *
 * Empty for now — email and password only. Add "google" / "github" here once
 * the provider is configured and you've tested the round-trip.
 */
const ENABLED: ProviderId[] = [];

/** Whether any social sign-in is available, so callers can hide the divider. */
export const hasProviders = ENABLED.length > 0;

export function ProviderButtons({
  inviteToken,
  next,
}: {
  inviteToken?: string;
  next?: string;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const providers = ALL_PROVIDERS.filter((p) => ENABLED.includes(p.id));

  if (providers.length === 0) return null;

  async function signInWith(provider: ProviderId, label: string) {
    setBusy(provider);
    try {
      const params = new URLSearchParams();
      if (inviteToken) params.set("invite", inviteToken);
      if (next) params.set("next", next);

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback${
            params.toString() ? `?${params}` : ""
          }`,
          queryParams: {
            // Always let people pick which account to use.
            prompt: "select_account",
          },
        },
      });
      if (error) throw error;
      // On success the browser navigates away — leave the spinner running.
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : `Could not continue with ${label}`
      );
      setBusy(null);
    }
  }

  return (
    <div
      className={cn(
        "grid gap-2",
        providers.length === 1 ? "grid-cols-1" : providers.length === 2 ? "grid-cols-2" : "grid-cols-3"
      )}
    >
      {providers.map((p) => (
        <Button
          key={p.id}
          type="button"
          variant="outline"
          className="h-11 gap-2"
          disabled={!!busy}
          onClick={() => signInWith(p.id, p.label)}
          aria-label={`Continue with ${p.label}`}
        >
          {busy === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <p.icon />}
          {providers.length === 1 && <span>Continue with {p.label}</span>}
        </Button>
      ))}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="currentColor" d="M12 11v2.8h4a3.4 3.4 0 0 1-1.5 2.2v1.8h2.4A7.3 7.3 0 0 0 19.5 12c0-.5 0-1-.1-1.4H12Z" />
      <path fill="currentColor" opacity="0.7" d="M12 20a7.4 7.4 0 0 0 5.1-1.9l-2.4-1.8a4.6 4.6 0 0 1-7-2.5H5.2v1.9A7.9 7.9 0 0 0 12 20Z" />
      <path fill="currentColor" opacity="0.5" d="M7.7 13.8a4.7 4.7 0 0 1 0-3l-2.5-1.9a7.9 7.9 0 0 0 0 6.8l2.5-1.9Z" />
      <path fill="currentColor" opacity="0.85" d="M12 7.5a4.3 4.3 0 0 1 3 1.2l2.2-2.2A7.6 7.6 0 0 0 12 4a7.9 7.9 0 0 0-6.8 3.9l2.5 1.9A4.7 4.7 0 0 1 12 7.5Z" />
    </svg>
  );
}
function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.3-1.1.6-1.4-2.2-.2-4.6-1.1-4.6-5 0-1.1.4-2 1-2.6-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.6 1 1.5 1 2.6 0 3.9-2.4 4.7-4.6 5 .3.3.6.9.6 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
    </svg>
  );
}
function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M16.4 12.8c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8-.7 0-1.7-.8-2.8-.8-1.4 0-2.8.8-3.5 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.5 2.2 2.6 2.1 1-.04 1.4-.7 2.7-.7 1.2 0 1.6.7 2.7.6 1.1 0 1.8-1 2.5-2 .8-1.2 1.1-2.3 1.1-2.4-.02-.02-2.1-.8-2.1-3.1ZM14.3 6.2c.6-.7 1-1.7.9-2.7-.8 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6.9.1 1.9-.5 2.5-1.2Z" />
    </svg>
  );
}
