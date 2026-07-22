"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, Mail, MailCheck } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useInviteMember } from "@/hooks/use-team";
import type { OrgRole } from "@/lib/types";
import { cn } from "@/lib/utils";

export function InviteMemberDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const invite = useInviteMember();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgRole>("employee");
  const [error, setError] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [copied, setCopied] = useState(false);

  function reset() {
    setEmail("");
    setRole("employee");
    setError("");
    setInviteUrl("");
    setEmailSent(false);
    setEmailError("");
    setCopied(false);
  }

  function submit() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("Enter a valid email");
      return;
    }
    setError("");

    invite.mutate(
      { email, orgRole: role },
      {
        onSuccess: (result) => {
          setInviteUrl(result.inviteUrl);
          setEmailSent(result.emailSent);
          setEmailError(result.emailError ?? "");

          if (result.emailSent) {
            toast.success(`Invitation sent to ${email}`);
          } else {
            // The invite still exists — the link below is the fallback.
            toast.warning("Invite created, but the email didn't send");
          }
        },
        onError: (err) => {
          // The seat-limit trigger surfaces here.
          setError(err instanceof Error ? err.message : "Could not create invite");
        },
      }
    );
  }

  async function copyLink() {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    toast.success("Link copied");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent>
        {inviteUrl ? (
          <>
            <DialogHeader>
              <div
                className={cn(
                  "mb-2 flex h-11 w-11 items-center justify-center rounded-xl",
                  emailSent ? "bg-success/10" : "bg-warning/10"
                )}
              >
                {emailSent ? (
                  <MailCheck className="h-5 w-5 text-success" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-warning" />
                )}
              </div>
              <DialogTitle>
                {emailSent ? `Invitation sent to ${email}` : `Invite created for ${email}`}
              </DialogTitle>
              <DialogDescription>
                {emailSent
                  ? `They'll get an email with a link to join as ${
                      role === "employee" ? "an employee" : "an admin"
                    }. It expires in 14 days.`
                  : "The invitation is saved, but the email didn't go out. Share the link below instead."}
              </DialogDescription>
            </DialogHeader>

            {!emailSent && emailError && (
              <p className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs text-warning">
                {emailError}
              </p>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                {emailSent ? "Backup link" : "Invitation link"}
              </p>
              <div className="flex gap-2">
                <Input readOnly value={inviteUrl} className="font-mono text-xs" />
                <Button variant="outline" size="icon" onClick={copyLink} aria-label="Copy link">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <DialogFooter>
              <Button variant="ghost" onClick={reset}>
                Invite someone else
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Invite a member</DialogTitle>
              <DialogDescription>
                They&apos;ll appear as pending until they accept.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teammate@company.com"
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                />
                {error && <p className="text-xs text-destructive">{error}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={role} onValueChange={(v) => setRole(v as OrgRole)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin — full access</SelectItem>
                    <SelectItem value="employee">Employee — scoped access</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={submit} disabled={invite.isPending}>
                <Mail className="h-4 w-4" />
                Create invite
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
