"use client";

import { useMemo, useState } from "react";
import { Check, Search, Trash2, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  useAddGroupMembers,
  useRemoveGroupMember,
  useDeleteConversation,
} from "@/hooks/use-chat";
import { useTeam } from "@/hooks/use-team";
import { useRole } from "@/hooks/use-role";
import { memberById } from "@/lib/lookups";
import type { Conversation } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GroupManageDialog({
  conversation: c,
  open,
  onOpenChange,
  onDeleted,
}: {
  conversation: Conversation;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDeleted: () => void;
}) {
  const { currentUser } = useRole();
  const { data: team } = useTeam();
  const addMembers = useAddGroupMembers();
  const removeMember = useRemoveGroupMember();
  const deleteConv = useDeleteConversation();

  const [query, setQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Only the creator manages the group (add/remove/delete).
  const canManage = c.createdBy === currentUser.id;
  const memberIds = new Set(c.members.map((m) => m.profileId));

  // Teammates not already in the group.
  const addable = useMemo(
    () =>
      (team ?? []).filter(
        (m) =>
          m.status === "active" &&
          !memberIds.has(m.id) &&
          m.name.toLowerCase().includes(query.toLowerCase())
      ),
    [team, memberIds, query]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{c.name ?? "Group"}</DialogTitle>
          <DialogDescription>
            {c.members.length} member{c.members.length === 1 ? "" : "s"}
            {!canManage && " · only the group creator can change members"}
          </DialogDescription>
        </DialogHeader>

        {/* Current members */}
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Members</p>
          {c.members.map((m) => {
            const tm = memberById(m.profileId);
            const isCreator = m.profileId === c.createdBy;
            return (
              <div key={m.profileId} className="flex items-center gap-3 rounded-lg px-1 py-1.5">
                <MemberAvatar member={{ name: tm?.name ?? "?", avatarUrl: tm?.avatarUrl }} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {tm?.name ?? "Unknown"}
                    {m.profileId === currentUser.id && " (you)"}
                  </p>
                  {isCreator && <p className="text-[11px] text-muted-foreground">Group creator</p>}
                </div>
                {canManage && !isCreator && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={removeMember.isPending}
                    onClick={() =>
                      removeMember.mutate(
                        { conversationId: c.id, profileId: m.profileId },
                        { onSuccess: () => toast.success(`${tm?.name ?? "Member"} removed`) }
                      )
                    }
                    aria-label="Remove member"
                  >
                    <UserMinus className="h-4 w-4 text-danger" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        {/* Add members */}
        {canManage && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Add people
            </p>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search teammates…"
                className="h-9 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="max-h-40 space-y-0.5 overflow-y-auto">
              {addable.length === 0 ? (
                <p className="py-3 text-center text-xs text-muted-foreground">
                  {query ? "No matches." : "Everyone's already in this group."}
                </p>
              ) : (
                addable.map((m) => (
                  <button
                    key={m.id}
                    onClick={() =>
                      addMembers.mutate(
                        { conversationId: c.id, memberIds: [m.id] },
                        { onSuccess: () => toast.success(`${m.name} added`) }
                      )
                    }
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent/40"
                    )}
                  >
                    <MemberAvatar member={{ name: m.name, avatarUrl: m.avatarUrl }} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm">{m.name}</span>
                    <UserPlus className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Delete group */}
        {canManage && (
          <div className="border-t pt-3">
            <Button
              variant="outline"
              className="w-full border-danger/30 text-danger hover:bg-danger/10 hover:text-danger"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" /> Delete group
            </Button>
          </div>
        )}

        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Delete this group?"
          description={`"${c.name ?? "This group"}" and all its messages will be permanently removed for everyone.`}
          confirmLabel="Delete group"
          onConfirm={() =>
            deleteConv.mutate(c.id, {
              onSuccess: () => {
                toast.success("Group deleted");
                onOpenChange(false);
                onDeleted();
              },
            })
          }
        />
      </DialogContent>
    </Dialog>
  );
}
