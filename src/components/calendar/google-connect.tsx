"use client";

import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

/**
 * Placeholder for Google Calendar sync. No OAuth here — this only reserves
 * the layout and explains what's coming, so the real flow can slot in later.
 */
export function GoogleConnectBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  if (dismissed) return null;

  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl border bg-secondary/40 p-4 sm:flex-row sm:items-center">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card shadow-sm">
          <GoogleIcon />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Connect Google Calendar</p>
          <p className="text-sm text-muted-foreground">
            Bring your meetings in automatically and keep both calendars in step.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>
            Connect
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
              <GoogleIcon className="h-6 w-6" />
            </div>
            <DialogTitle className="flex items-center gap-2">
              Google Calendar sync
              <Badge variant="muted" className="gap-1">
                <Sparkles className="h-3 w-3" />
                Coming soon
              </Badge>
            </DialogTitle>
            <DialogDescription>
              Two-way sync is on the way. Once it lands you'll be able to pull your Google
              events into Jibraeel.ai and push meetings back out.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <SyncToggleRow label="Import Google events" hint="Show your Google meetings here" />
            <SyncToggleRow label="Export Jibraeel.ai events" hint="Push meetings to Google" />
            <SyncToggleRow label="Sync task due dates" hint="Mirror due dates as all-day events" />
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              Close
            </Button>
            <Button disabled>Connect account</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function SyncToggleRow({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border p-3 opacity-60">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch disabled />
    </div>
  );
}

function GoogleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path fill="#4285F4" d="M12 11v2.8h4a3.4 3.4 0 0 1-1.5 2.2v1.8h2.4A7.3 7.3 0 0 0 19.5 12c0-.5 0-1-.1-1.4H12Z" />
      <path fill="#34A853" d="M12 20a7.4 7.4 0 0 0 5.1-1.9l-2.4-1.8a4.6 4.6 0 0 1-7-2.5H5.2v1.9A7.9 7.9 0 0 0 12 20Z" />
      <path fill="#FBBC05" d="M7.7 13.8a4.7 4.7 0 0 1 0-3l-2.5-1.9a7.9 7.9 0 0 0 0 6.8l2.5-1.9Z" />
      <path fill="#EA4335" d="M12 7.5a4.3 4.3 0 0 1 3 1.2l2.2-2.2A7.6 7.6 0 0 0 12 4a7.9 7.9 0 0 0-6.8 3.9l2.5 1.9A4.7 4.7 0 0 1 12 7.5Z" />
    </svg>
  );
}
