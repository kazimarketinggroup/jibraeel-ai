"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Loader2, MailCheck } from "lucide-react";
import { z } from "zod";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ProviderButtons, hasProviders } from "./provider-buttons";
import { supabase } from "@/lib/supabase/client";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters"),
});

const signupSchema = z.object({
  name: z.string().min(2, "Enter your name"),
  // Only required when creating a brand-new workspace; people joining via an
  // invite don't name a company.
  companyName: z.string().optional(),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters"),
});

const newWorkspaceSchema = signupSchema.extend({
  companyName: z.string().min(2, "Enter your company name"),
});

type Mode = "login" | "signup";
type SignupValues = z.infer<typeof signupSchema>;

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  // Set once signup succeeds but the account still needs email confirmation.
  const [pendingEmail, setPendingEmail] = useState("");
  const [resending, setResending] = useState(false);

  // An invite token routes the new account into an existing organization.
  const inviteToken = searchParams.get("invite") ?? undefined;
  const nextPath = searchParams.get("next") ?? undefined;

  // The OAuth callback redirects back here with a message when sign-in fails.
  const callbackError = searchParams.get("error");
  useEffect(() => {
    if (callbackError) {
      setFormError(callbackError);
      toast.error(callbackError);
    }
  }, [callbackError]);

  const schema =
    mode === "login"
      ? loginSchema
      : inviteToken
      ? signupSchema
      : newWorkspaceSchema;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupValues>({
    resolver: zodResolver(schema as typeof signupSchema),
    defaultValues: {
      // An invite link carries the address it was issued to.
      email: searchParams.get("email") ?? "",
    },
  });

  async function onSubmit(values: SignupValues) {
    setSubmitting(true);
    setFormError("");

    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password,
        });
        if (error) throw error;

        // Work out where they belong before navigating, so we land on the
        // right screen once instead of bouncing through /dashboard first.
        let destination = nextPath ?? "/dashboard";
        if (data.user) {
          const { data: admin } = await supabase
            .from("platform_admins")
            .select("id")
            .eq("id", data.user.id)
            .eq("is_active", true)
            .maybeSingle();
          if (admin) destination = "/admin";
        }

        toast.success("Welcome back");
        // replace() keeps the login page out of history.
        router.replace(destination);
        return;
      }

      // Metadata is read by the `handle_new_user` trigger: with an invite
      // token they join that organization, otherwise a new one is created
      // with them as owner.
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
          data: {
            full_name: values.name,
            company_name: values.companyName,
            ...(inviteToken ? { invite_token: inviteToken } : {}),
          },
        },
      });
      if (error) throw error;

      // With email confirmation on, Supabase returns a user but no session —
      // that's our cue to ask them to check their inbox.
      if (data.user && !data.session) {
        setPendingEmail(values.email);
        return;
      }

      toast.success("Account created");
      router.replace("/onboarding");
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Something went wrong";
      // Supabase reports a failed confirmation-email send as a generic 500,
      // which tells the person nothing useful.
      const message = /sending confirmation email/i.test(raw)
        ? "We couldn't send the confirmation email. Please try again shortly, or contact support if it keeps happening."
        : raw;
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function resendConfirmation() {
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      if (error) throw error;
      toast.success("Confirmation email sent again");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not resend");
    } finally {
      setResending(false);
    }
  }

  // Signup succeeded — now they need to confirm their email address.
  if (pendingEmail) {
    return (
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
          <MailCheck className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Check your email</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          We&apos;ve sent a confirmation link to
        </p>
        <p className="mt-1 font-medium">{pendingEmail}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          Click the link in that email to activate your account, then sign in.
        </p>

        <div className="mt-8 space-y-2">
          <Button variant="outline" className="w-full" asChild>
            <Link href="/login">Go to sign in</Link>
          </Button>
          <Button
            variant="ghost"
            className="w-full text-muted-foreground"
            onClick={resendConfirmation}
            disabled={resending}
          >
            {resending && <Loader2 className="h-4 w-4 animate-spin" />}
            Resend email
          </Button>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Can&apos;t find it? Check your spam folder.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "login"
            ? "Sign in to your Jibraeel.ai workspace."
            : inviteToken
            ? "You've been invited — set up your account to join."
            : "Start your 14-day free trial. No card required."}
        </p>
      </div>

      {hasProviders && (
        <>
          <ProviderButtons inviteToken={inviteToken} next={nextPath} />
          <div className="my-6 flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">or</span>
            <Separator className="flex-1" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {mode === "signup" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" placeholder="Alex Morgan" {...register("name")} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            {/* Invited people join an existing workspace, so no company name. */}
            {!inviteToken && (
              <div className="space-y-1.5">
                <Label htmlFor="companyName">Company name</Label>
                <Input id="companyName" placeholder="Acme Inc." {...register("companyName")} />
                {errors.companyName && (
                  <p className="text-xs text-destructive">{errors.companyName.message}</p>
                )}
              </div>
            )}
          </>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="you@company.com" {...register("email")} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {mode === "login" && (
              <Link href="#" className="text-xs text-muted-foreground hover:text-foreground">
                Forgot?
              </Link>
            )}
          </div>
          <Input id="password" type="password" placeholder="••••••••" {...register("password")} />
          {errors.password && (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          )}
        </div>

        {formError && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {formError}
          </p>
        )}

        <Button type="submit" className="w-full" size="lg" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "login" ? "Sign in" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            New to Jibraeel.ai?{" "}
            <Link href="/signup" className="font-medium text-foreground hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-foreground hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
