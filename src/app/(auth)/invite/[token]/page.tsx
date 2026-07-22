"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { Logo } from "@/components/brand";
import { supabase } from "@/lib/supabase/client";

interface InvitePreview {
  email: string;
  orgRole: "owner" | "admin" | "employee";
  organizationName: string;
  inviterName?: string;
  expiresAt: string;
}

const ROLE_LABEL = {
  owner: "Owner",
  admin: "Admin",
  employee: "Employee",
} as const;

/**
 * Public invite acceptance. Anyone with the link can open this, so the
 * lookup runs against a security-definer function rather than reading the
 * invites table directly (RLS keeps that admin-only).
 */
export default function InvitePage({ params }: { params: { token: string } }) {
  const router = useRouter();

  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    let active = true;

    supabase
      .rpc("get_invite_preview", { p_token: params.token })
      .then(({ data, error }) => {
        if (!active) return;

        if (error) {
          setLoadError(error.message);
        } else if (!data || (Array.isArray(data) && data.length === 0)) {
          setLoadError("This invitation is invalid, expired, or already used.");
        } else {
          const row = Array.isArray(data) ? data[0] : data;
          setInvite({
            email: row.email,
            orgRole: row.org_role,
            organizationName: row.organization_name,
            inviterName: row.inviter_name ?? undefined,
            expiresAt: row.expires_at,
          });
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [params.token]);

  async function accept() {
    if (!invite) return;

    if (name.trim().length < 2) {
      setFormError("Enter your name");
      return;
    }
    if (password.length < 8) {
      setFormError("Password must be at least 8 characters");
      return;
    }

    setSubmitting(true);
    setFormError("");

    try {
      // The signup trigger reads invite_token and drops them straight into
      // the inviting organization with the role they were given.
      const { data, error } = await supabase.auth.signUp({
        email: invite.email,
        password,
        options: {
          data: { full_name: name.trim(), invite_token: params.token },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (error) throw error;

      if (data.user && !data.session) {
        toast.success("Account created — check your email to confirm it");
        router.replace("/login");
        return;
      }

      toast.success(`Welcome to ${invite.organizationName}`);
      router.replace("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not accept the invitation";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="w-full max-w-md space-y-4">
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (loadError || !invite) {
    return (
      <div className="w-full max-w-md">
        <div className="rounded-2xl border bg-card p-8 text-center shadow-soft">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10">
            <AlertCircle className="h-6 w-6 text-danger" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Invitation unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
          <p className="mt-4 text-sm text-muted-foreground">
            Ask whoever invited you to send a fresh link.
          </p>
          <Button variant="outline" className="mt-6 w-full" asChild>
            <Link href="/login">Go to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl border bg-card p-8 shadow-soft">
        <div className="flex flex-col items-center text-center">
          <Logo className="h-12 w-12 rounded-2xl" />
          <h1 className="mt-5 text-xl font-bold tracking-tight">
            You&apos;re invited to join {invite.organizationName}
          </h1>
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-xl border bg-secondary/40 p-4">
          <MemberAvatar member={{ name: invite.inviterName ?? invite.organizationName }} />
          <div className="min-w-0 flex-1 text-sm">
            <p>
              {invite.inviterName ? (
                <>
                  <span className="font-medium">{invite.inviterName}</span> invited you
                </>
              ) : (
                <>You&apos;ve been invited</>
              )}{" "}
              as <Badge variant="muted">{ROLE_LABEL[invite.orgRole]}</Badge>
            </p>
            <p className="mt-0.5 truncate text-muted-foreground">{invite.email}</p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jordan Lee"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Set a password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              onKeyDown={(e) => e.key === "Enter" && accept()}
            />
          </div>

          {formError && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {formError}
            </p>
          )}
        </div>

        <Button className="mt-6 w-full" size="lg" onClick={accept} disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Accept invitation
        </Button>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Joining as {invite.email}
        </p>
      </div>
    </div>
  );
}
