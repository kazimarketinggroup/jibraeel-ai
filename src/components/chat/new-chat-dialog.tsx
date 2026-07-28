"use client";

import { useMemo, useState } from "react";
import { Check, Search, Users } from "lucide-react";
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
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { useTeam } from "@/hooks/use-team";
import { useRole } from "@/hooks/use-role";
import { useCreateGroup, useOpenDirect } from "@/hooks/use-chat";
import { cn } from "@/lib/utils";

export function NewChatDialog({
  open,
  onOpenChange,
  onOpened,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onOpened: (conversationId: string) => void;
}) {
  const { currentUser } = useRole();
  const { data: team } = useTeam();
  const openDirect = useOpenDirect();
  const createGroup = useCreateGroup();

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [groupName, setGroupName] = useState("");

  // Everyone in the workspace except me.
  const candidates = useMemo(
    () =>
      (team ?? []).filter(
        (m) =>
          m.status === "active" &&
          m.id !== currentUser.id &&
          m.name.toLowerCase().includes(query.toLowerCase())
      ),
    [team, currentUser.id, query]
  );

  const isGroup = selected.length > 1;

  function reset() {
    setQuery("");
    setSelected([]);
    setGroupName("");
  }

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function start() {
    if (selected.length === 0) return;
    if (isGroup) {
      if (!groupName.trim()) {
        toast.error("Give the group a name");
        return;
      }
      createGroup.mutate(
        { name: groupName.trim(), memberIds: selected },
        {
          onSuccess: (id) => {
            onOpened(id);
            onOpenChange(false);
            reset();
          },
        }
      );
    } else {
      openDirect.mutate(selected[0], {
        onSuccess: (id) => {
          onOpened(id);
          onOpenChange(false);
          reset();
        },
      });
    }
  }

  const busy = openDirect.isPending || createGroup.isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New chat</DialogTitle>
          <DialogDescription>
            Pick one teammate for a direct message, or several for a group.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search teammates…"
            className="h-10 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="max-h-56 space-y-1 overflow-y-auto">
          {candidates.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No teammates found.</p>
          )}
          {candidates.map((m) => {
            const picked = selected.includes(m.id);
            return (
              <button
                key={m.id}
                onClick={() => toggle(m.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors",
                  picked ? "border-foreground bg-accent/40" : "hover:bg-accent/30"
                )}
              >
                <MemberAvatar member={{ name: m.name }} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                </div>
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                    picked ? "border-foreground bg-foreground text-background" : "border-input"
                  )}
                >
                  {picked && <Check className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })}
        </div>

        {isGroup && (
          <div className="flex items-center gap-2 rounded-xl border bg-secondary/40 p-2">
            <Users className="ml-1 h-4 w-4 text-muted-foreground" />
            <Input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name"
              className="border-0 bg-transparent focus-visible:ring-0"
            />
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={selected.length === 0 || busy} onClick={start}>
            {isGroup ? `Create group (${selected.length})` : "Start chat"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
