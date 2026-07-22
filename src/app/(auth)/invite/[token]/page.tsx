"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { Logo } from "@/components/brand";

export default function InvitePage({ params }: { params: { token: string } }) {
  const router = useRouter();
  const [accepting, setAccepting] = useState(false);

  // In a real app the token resolves to inviter + workspace. Mocked here.
  const invite = {
    workspace: "Kazi Marketing Group",
    inviterName: "Sarah Chen",
    role: "Employee",
    email: "you@company.com",
  };

  function accept() {
    setAccepting(true);
    setTimeout(() => router.push("/dashboard"), 800);
  }

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl border bg-card p-8 shadow-soft">
        <div className="flex flex-col items-center text-center">
          <Logo className="h-12 w-12 rounded-2xl" />
          <h1 className="mt-5 text-xl font-bold tracking-tight">
            You're invited to join {invite.workspace}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Invite code <span className="font-mono text-foreground">{params.token}</span>
          </p>
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-xl border bg-secondary/40 p-4">
          <MemberAvatar member={{ name: invite.inviterName }} />
          <div className="text-sm">
            <p>
              <span className="font-medium">{invite.inviterName}</span> invited you as an{" "}
              <span className="font-medium">{invite.role}</span>
            </p>
            <p className="text-muted-foreground">Join to start collaborating.</p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" placeholder="Jordan Lee" defaultValue="" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Set a password</Label>
            <Input id="password" type="password" placeholder="••••••••" />
          </div>
        </div>

        <Button className="mt-6 w-full" size="lg" onClick={accept} disabled={accepting}>
          {accepting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          Accept invite
        </Button>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Joining as {invite.email}
        </p>
      </div>
    </div>
  );
}
