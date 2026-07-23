import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Sign in — Jibraeel.ai" };

export default function LoginPage() {
  return (
    // AuthForm reads the query string (invite token, next path, OAuth errors),
    // so it needs a boundary to be prerendered.
    <Suspense fallback={<AuthFormSkeleton />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}

function AuthFormSkeleton() {
  return (
    <div className="w-full max-w-sm space-y-4">
      <Skeleton className="mx-auto h-8 w-40" />
      <Skeleton className="mx-auto h-4 w-56" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}
